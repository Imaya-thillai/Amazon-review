# HerPath 2.0: Women's Career Return Navigator

An AWS serverless web application that helps women returning to work after a career break turn their prior experience and break-era strengths into:

1. **Skills-Gap Analysis** (existing strengths, transferable skills, missing skills with bridge actions)
2. **12-Week Re-Entry Roadmap** calibrated to weekly hours available
3. **Reframed Resume Summary & 3 Interview Talking Points** about the career break
4. **Confidence-Building Action List** plus saved profile & past plan history

## Architecture

```mermaid
flowchart LR
    User["User Browser (Mobile / Desktop)"] -->|HTTPS| CF["Amazon CloudFront"]
    CF -->|OAC| S3["Amazon S3 (React + Vite + config.json)"]
    User -->|POST /plan & GET /plans/{userId}| APIGW["Amazon API Gateway (REST)"]
    APIGW --> GenLambda["Lambda: generate-plan (Node.js 20)"]
    APIGW --> ListLambda["Lambda: list-plans (Node.js 20)"]
    GenLambda -->|Converse API: amazon.nova-lite-v1:0| Bedrock["Amazon Bedrock (us-east-1)"]
    GenLambda -->|PutItem| DDB["Amazon DynamoDB (pk: userId, sk: planId)"]
    ListLambda -->|Query| DDB
```

## Project Structure

- `/frontend` — React + Vite + TypeScript single-page app reading API endpoint at runtime from `/config.json`
- `/backend` — Node.js 20 Lambda handlers (`generate-plan`, `list-plans`) built with `esbuild` + unit tests
- `/infra` — Single-stack AWS CDK TypeScript app (`HerPathStack`)

## Prerequisites

- Node.js 20+ and npm
- AWS CLI v2 configured for target account in `us-east-1`
- CDK bootstrap completed in the target account/region (`npx cdk bootstrap`)
- Amazon Bedrock model access for `amazon.nova-lite-v1:0` in `us-east-1`

## Build & Deploy Steps

```bash
# 1. Build backend Lambdas
cd backend
npm install
npm run typecheck
npm run build
npm test

# 2. Build frontend static bundle
cd ../frontend
npm install
npm run build

# 3. Synthesize & deploy CDK stack
cd ../infra
npm install
npx cdk synth
npx cdk deploy --require-approval never
```

The CDK deployment generates `/config.json` in the S3 bucket containing `{ "apiUrl": "<ApiGatewayUrl>" }`, invalidates CloudFront, and prints `WebsiteUrl` and `ApiUrl` in stack outputs.

## Smoke Testing the API

```bash
# Generate and save a plan
curl -X POST "${API_URL}plan" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "ananya.rao@herpath.demo",
    "previousRole": "Senior Product Analyst",
    "breakLength": "3 years",
    "breakReason": "Caregiving and family relocation",
    "skills": ["SQL", "Excel", "A/B testing", "Stakeholder communication"],
    "targetRole": "Product Manager",
    "weeklyHours": 10,
    "location": "Austin, TX (Hybrid)"
  }'

# List saved plans for the user
curl "${API_URL}plans/ananya.rao@herpath.demo"
```

## Cost Notes (Low-Traffic / Prototype Estimate)

All compute, API, storage, and AI components are pay-per-use with near-zero idle cost:

- **Amazon S3 + CloudFront**: Free tier covers 5 GB S3 storage and 1 TB/month CloudFront data transfer; low-traffic hosting typically costs < \$1/month.
- **API Gateway (REST)**: \$3.50 per million requests (negligible at low traffic).
- **AWS Lambda**: 1M free requests and 400,000 GB-seconds/month in AWS Free Tier.
- **Amazon DynamoDB (On-Demand)**: \$1.25 per million write request units and \$0.25 per million read request units; 25 GB storage free tier.
- **Amazon Bedrock (`amazon.nova-lite-v1:0`)**: Pay-per-token (~1K input + ~1.5K output tokens per plan generation, typically fractions of a cent per generated roadmap).
