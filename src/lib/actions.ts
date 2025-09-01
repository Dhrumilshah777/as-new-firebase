
'use server';

import { generatePhotoCaption } from '@/ai/flows/generate-photo-caption';
import { z } from 'zod';

const photoFormSchema = z.object({
  photo: z.instanceof(File).refine(file => file.size > 0, 'Photo is required.'),
  keywords: z.string().min(1, 'Keywords are required.'),
  style: z.string().optional(),
});

async function fileToDataURI(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64 = buffer.toString('base64');
    return `data:${file.type};base64,${base64}`;
}

export async function generateCaptionAction(prevState: any, formData: FormData) {
  const validatedFields = photoFormSchema.safeParse({
    photo: formData.get('photo'),
    keywords: formData.get('keywords'),
    style: formData.get('style'),
  });

  if (!validatedFields.success) {
    const errorMsg = validatedFields.error.flatten().fieldErrors.photo?.[0] ?? validatedFields.error.flatten().fieldErrors.keywords?.[0] ?? "Invalid data.";

    return {
      message: errorMsg,
      errors: validatedFields.error.flatten().fieldErrors,
      caption: null,
    };
  }
  
  const { photo, keywords, style } = validatedFields.data;

  try {
    const photoDataUri = await fileToDataURI(photo);

    const result = await generatePhotoCaption({
      photoDataUri,
      keywords,
      style: style || 'creative',
    });

    return {
      message: 'Caption generated successfully!',
      caption: result.caption,
      errors: null,
    };
  } catch (error) {
    console.error(error);
    return {
      message: 'An unexpected error occurred. Please try again.',
      caption: null,
      errors: null,
    };
  }
}


const contactFormSchema = z.object({
    name: z.string().min(2, { message: "Name must be at least 2 characters." }),
    email: z.string().email({ message: "Please enter a valid email address." }),
    phone: z.string().min(10, { message: "Please enter a valid 10-digit phone number." }),
    description: z.string().min(10, { message: "Description must be at least 10 characters." }),
});

export async function submitContactForm(prevState: any, formData: FormData) {
    const name = formData.get('name');
    const email = formData.get('email');
    const phone = formData.get('phone');
    const description = formData.get('description');

    const validatedFields = contactFormSchema.safeParse({
        name,
        email,
        phone,
        description,
    });

    if (!validatedFields.success) {
        const isFormEmpty = !name && !email && !phone && !description;
        const message = isFormEmpty 
            ? "Please fill out the form before submitting." 
            : "Please check the form for errors.";
        
        const errors = validatedFields.error.flatten().fieldErrors;

        // If the form is empty, we create a generic error object to trigger the toast
        // without showing field-specific messages.
        const finalErrors = isFormEmpty 
            ? { form: [message] } 
            : errors;


        return {
            message,
            errors: finalErrors,
            isSuccess: false,
        };
    }

    try {
        const response = await fetch('https://formspree.io/f/xwpqnvqk', {
            method: 'POST',
            body: formData,
            headers: {
                'Accept': 'application/json'
            }
        });

        if (response.ok) {
            return {
                message: 'Thank you for your message! We will get back to you soon.',
                errors: null,
                isSuccess: true,
            };
        } else {
            return {
                message: 'Something went wrong. Please try again.',
                errors: null,
                isSuccess: false,
            };
        }
    } catch (error) {
        console.error('Error submitting contact form:', error);
        return {
            message: 'An unexpected error occurred. Please try again later.',
            errors: null,
            isSuccess: false,
        };
    }
}
