import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { newsletterSubscribers } from '@/lib/db/schema';
const schema=z.object({email:z.string().email()});
export async function POST(req:NextRequest){const p=schema.safeParse(await req.json());if(!p.success)return NextResponse.json({error:'Enter a valid email address.'},{status:400});try{await db.insert(newsletterSubscribers).values({email:p.data.email,source:'website'});return NextResponse.json({ok:true});}catch{return NextResponse.json({ok:true});}}
