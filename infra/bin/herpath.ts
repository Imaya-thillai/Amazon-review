import * as cdk from "aws-cdk-lib";
import { HerPathStack } from "../lib/herpath-stack.js";

const app = new cdk.App();

new HerPathStack(app, "HerPathStack", {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || "us-east-1",
  },
  description: "HerPath 2.0: Women's Career Return Navigator (S3/CloudFront, API Gateway, Lambda, DynamoDB, Bedrock Nova Lite)",
});
