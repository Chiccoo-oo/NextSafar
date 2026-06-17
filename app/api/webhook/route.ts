export async function POST(request: Request) {
  try {
    const data = await request.json();

    const webhookUrl = process.env.N8N_WEBHOOK_URL;
    if (!webhookUrl) {
      console.error('[Travel Buddy] N8N_WEBHOOK_URL is not set in environment variables');
      return Response.json(
        { success: false, error: 'Webhook URL configuration is missing' },
        { status: 500 }
      );
    }

    const response = await fetch(
      webhookUrl,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      }
    );

    if (response.ok) {
      return Response.json({ success: true });
    } else {
      console.error('[v0] N8N webhook error:', response.status, response.statusText);
      return Response.json(
        { success: false, error: 'Webhook request failed' },
        { status: response.status }
      );
    }
  } catch (error) {
    console.error('[v0] Webhook proxy error:', error);
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
