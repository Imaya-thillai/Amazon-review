import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { jsonResponse } from "./cors.js";

const ddbClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));

interface ApiGatewayEvent {
  httpMethod?: string;
  pathParameters?: Record<string, string | undefined> | null;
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

  const rawUserId = event.pathParameters?.userId;
  const userId = rawUserId ? decodeURIComponent(rawUserId).trim() : "";

  if (!userId) {
    return jsonResponse(400, { error: "Path parameter userId is required." });
  }

  try {
    const result = await ddbClient.send(
      new QueryCommand({
        TableName: tableName,
        KeyConditionExpression: "userId = :uid",
        ExpressionAttributeValues: {
          ":uid": userId,
        },
        ScanIndexForward: false,
      })
    );

    const plans = result.Items ?? [];
    return jsonResponse(200, {
      userId,
      count: plans.length,
      plans,
    });
  } catch (err) {
    console.error("Failed to list plans:", err);
    return jsonResponse(500, {
      error: "Failed to retrieve plans.",
      details: err instanceof Error ? err.message : "Unknown error",
    });
  }
};
