import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const apiKey = process.env.JSONBIN_API_KEY;

    if (!apiKey) {
      return NextResponse.json({ error: 'JSONBIN_API_KEY not configured. Get one at jsonbin.io' }, { status: 500 });
    }

    const res = await fetch('https://api.jsonbin.io/v3/b', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': apiKey,
        'X-Bin-Private': 'false'
      },
      body: JSON.stringify(data)
    });

    const result = await res.json();
    
    if (result.metadata?.id) {
      return NextResponse.json({ id: result.metadata.id });
    }

    return NextResponse.json({ error: 'Failed to save plan' }, { status: 500 });
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'ID is required' }, { status: 400 });
  }

  const apiKey = process.env.JSONBIN_API_KEY;

  try {
    const headers: Record<string, string> = {};
    if (apiKey) {
       headers['X-Master-Key'] = apiKey;
    }
    
    const res = await fetch(`https://api.jsonbin.io/v3/b/${id}`, {
      headers
    });
    
    const result = await res.json();
    if (result.record) {
      return NextResponse.json(result.record);
    }
    
    return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch plan' }, { status: 500 });
  }
}
