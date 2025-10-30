import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // Get the form data from the request
    const formData = await request.formData();

    // Log what we're receiving for debugging
    const fileData = {
      claim_doc_img: [],
      prescription_img: [],
      discharge_pdf: [],
    };
    
    for (const [key, value] of formData.entries()) {
      if (value instanceof File) {
        console.log(`File received: ${key} - ${value.name} (${value.size} bytes, ${value.type})`);
        
        if (key.startsWith('claim_doc_img')) {
          fileData.claim_doc_img.push(value.name);
        } else if (key.startsWith('prescription_img')) {
          fileData.prescription_img.push(value.name);
        } else if (key.startsWith('discharge_pdf')) {
          fileData.discharge_pdf.push(value.name);
        }
      }
    }
    
    console.log('Forwarding to Flask API with files:', fileData);
    
    // Forward the request to your Python Flask API
    const response = await fetch('http://127.0.0.1:5000/api/analyze-claim', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Flask API error:', errorText);
      return NextResponse.json(
        { status: 'error', message: errorText },
        { status: response.status }
      );
    }

    const result = await response.json();
    console.log('Flask API success response received');
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error proxying to Flask API:', error);
    return NextResponse.json(
      { 
        status: 'error', 
        message: error instanceof Error ? error.message : 'Failed to connect to analysis API' 
      },
      { status: 500 }
    );
  }
}

