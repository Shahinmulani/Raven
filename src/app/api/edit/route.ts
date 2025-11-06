import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const { selectedText, editRequest, fullContent } = await request.json();

    if (!selectedText || !editRequest) {
      return NextResponse.json(
        { error: 'selectedText and editRequest are required' },
        { status: 400 }
      );
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'OPENAI_API_KEY is not configured' },
        { status: 500 }
      );
    }

    const model = process.env.OPENAI_MODEL || 'gpt-4-turbo-preview';

    const prompt = `You are a helpful text editor. The user has selected the following text from a markdown document:

"${selectedText}"

They want you to: ${editRequest}

Please return ONLY the edited version of the selected text. Do not include any explanations, markdown formatting around it, or additional text. Just return the edited text that should replace the selection.`;

    const completion = await openai.chat.completions.create({
      model: model,
      messages: [
        {
          role: 'system',
          content: 'You are a helpful text editor. Return only the edited text without any additional formatting or explanations.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 1000,
    });

    const editedText = completion.choices[0]?.message?.content?.trim() || '';

    return NextResponse.json({ editedText });
  } catch (error: any) {
    console.error('Error calling OpenAI API:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process edit request' },
      { status: 500 }
    );
  }
}

