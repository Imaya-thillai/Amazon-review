import * as path from "node:path";
import * as cdk from "aws-cdk-lib";
import { Duration, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import { Construct } from "constructs";

export class HerPathStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const plansTable = new dynamodb.Table(this, "PlansTable", {
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "planId", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const generatePlanFn = new lambda.Function(this, "GeneratePlanFunction", {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "index.handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "../../backend/dist/generate-plan")),
      timeout: Duration.seconds(30),
      memorySize: 512,
      environment: {
        PLANS_TABLE_NAME: plansTable.tableName,
        BEDROCK_MODEL_ID: "amazon.nova-lite-v1:0",
        BEDROCK_REGION: "us-east-1",
      },
    });

    plansTable.grantWriteData(generatePlanFn);
    generatePlanFn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["bedrock:InvokeModel"],
        resources: ["arn:aws:bedrock:us-east-1::foundation-model/amazon.nova-lite-v1:0"],
      })
    );

    const listPlansFn = new lambda.Function(this, "ListPlansFunction", {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "index.handler",
      code: lambda.Code.fromAsset(path.join(__dirname, "../../backend/dist/list-plans")),
      timeout: Duration.seconds(10),
      memorySize: 256,
      environment: {
        PLANS_TABLE_NAME: plansTable.tableName,
      },
    });

    plansTable.grantReadData(listPlansFn);

    const api = new apigateway.RestApi(this, "HerPathApi", {
      restApiName: "HerPath20Api",
      description: "HerPath 2.0 Career Return Navigator REST API",
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: ["GET", "POST", "OPTIONS"],
        allowHeaders: ["Content-Type", "Authorization"],
      },
    });

    const planResource = api.root.addResource("plan");
    planResource.addMethod("POST", new apigateway.LambdaIntegration(generatePlanFn));

    const plansResource = api.root.addResource("plans");
    const userPlansResource = plansResource.addResource("{userId}");
    userPlansResource.addMethod("GET", new apigateway.LambdaIntegration(listPlansFn));

    const websiteBucket = new s3.Bucket(this, "WebsiteBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const distribution = new cloudfront.Distribution(this, "WebsiteDistribution", {
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(websiteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      },
      defaultRootObject: "index.html",
      errorResponses: [
        {
          httpStatus: 403,
          responseHttpStatus: 200,
          responsePagePath: "/index.html",
        },
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: "/index.html",
        },
      ],
    });

    new s3deploy.BucketDeployment(this, "DeployFrontend", {
      sources: [
        s3deploy.Source.asset(path.join(__dirname, "../../frontend/dist")),
        s3deploy.Source.jsonData("config.json", { apiUrl: api.url }),
      ],
      destinationBucket: websiteBucket,
      distribution,
      distributionPaths: ["/*"],
    });

    new cdk.CfnOutput(this, "WebsiteUrl", {
      value: `https://${distribution.distributionDomainName}`,
      description: "Live CloudFront URL for HerPath 2.0",
    });

    new cdk.CfnOutput(this, "ApiUrl", {
      value: api.url,
      description: "API Gateway REST endpoint URL",
    });

    new cdk.CfnOutput(this, "PlansTableName", {
      value: plansTable.tableName,
      description: "DynamoDB table storing user career return plans",
    });
  }
}
