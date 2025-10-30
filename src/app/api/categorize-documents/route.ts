import { NextRequest, NextResponse } from 'next/server';
import { categorizeDocumentAction } from '@/app/actions';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { fileDataUri, fileName } = body;

    if (!fileDataUri || !fileName) {
      return NextResponse.json(
        { status: 'error', message: 'Missing fileDataUri or fileName' },
        { status: 400 }
      );
    }

    const result = await categorizeDocumentAction(fileDataUri, fileName);

    if (result.success) {
      return NextResponse.json({ status: 'success', data: result.data });
    } else {
      return NextResponse.json(
        { status: 'error', message: result.error },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error categorizing document:', error);
    return NextResponse.json(
      {
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to categorize document',
      },
      { status: 500 }
    );
  }
}

