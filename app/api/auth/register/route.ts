import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';

const schema=z.object({name:z.string().min(2),email:z.string().email(),password:z.string().min(8)});
export async function POST(req:NextRequest){
 const parsed=schema.safeParse(await req.json()); if(!parsed.success) return NextResponse.json({error:'Invalid registration details'},{status:400});
 const d=parsed.data;
 if(d.email.trim().toLowerCase()==='maphanga1sp@gmail.com') return NextResponse.json({error:'This email is reserved for the protected Super Admin setup.'},{status:403});
 try{await db.insert(users).values({name:d.name,email:d.email.toLowerCase(),passwordHash:await bcrypt.hash(d.password,10),role:'customer'});return NextResponse.json({ok:true});}
 catch{return NextResponse.json({error:'An account with this email already exists'},{status:409});}
}
