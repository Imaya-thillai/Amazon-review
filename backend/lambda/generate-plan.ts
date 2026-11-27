import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "node:crypto";
import { generateCareerPlan, MODEL_ID, parsePlanInput } from "./bedrock-plan.js";
import { jsonResponse } from "./cors.js";
import type { StoredPlanRecord } from "./types.js";

const ddbClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

interface ApiGatewayEvent {
  httpMethod?: string;
  body?: string | null;
}

export const handler = async (event: ApiGatewayEvent) => {
  if (event.httpMethod === "OPTIONS") {
    return jsonResponse(200, { ok: true });
  }

  const tableName = process.env.PLANS_TABLE_NAME || "";
  if (!tableName) {
    console.error("PLANS_TABLE_NAME is not configured.");
    return jsonResponse(500, { error: "Server configuration error." });
  }

  let parsedBody: unknown;
  try {
    parsedBody = event.body ? JSON.parse(event.body) : {};
  } catch {
    return jsonResponse(400, { error: "Invalid JSON request body." });
  }

  let input;
  try {
    input = parsePlanInput(parsedBody);
  } catch (err) {
    return jsonResponse(400, {
      error: err instanceof Error ? err.message : "Invalid input.",
    });
  }

  try {
    const plan = await generateCareerPlan(input);
    const createdAt = new Date().toISOString();
    const planId = `${createdAt}#${randomUUID().slice(0, 8)}`;
    const { userId, ...profile } = input;

    const item: StoredPlanRecord = {
      userId,
      planId,
      createdAt,
      profile,
      plan,
      modelId: MODEL_ID,
    };

    await ddbClient.send(
      new PutCommand({
        TableName: tableName,
        Item: item,
      })
    );

    return jsonResponse(201, item);
  } catch (err) {
    console.error("Failed to generate or save career plan:", err);
    return jsonResponse(500, {
      error: "Failed to generate career plan.",
      details: err instanceof Error ? err.message : "Unknown error",
    });
  }
};
