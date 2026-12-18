import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(creds) {
        if (!creds?.email || !creds?.password) return null;
        const [u] = await db.select().from(users)
          .where(eq(users.email, String(creds.email).trim().toLowerCase())).limit(1);
        if (!u?.passwordHash) return null;
        const ok = await bcrypt.compare(String(creds.password), u.passwordHash);
        return ok ? { id: u.id, email: u.email, name: u.name, role: u.role } : null;
      },
    }),
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
      ? [Google({
          clientId: process.env.AUTH_GOOGLE_ID,
          clientSecret: process.env.AUTH_GOOGLE_SECRET,
        })]
      : []),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'google') return true;
      const googleProfile = profile as { email_verified?: boolean } | undefined;
      const email = user.email?.trim().toLowerCase();
      if (!email || googleProfile?.email_verified !== true) return false;

      let [accountUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (!accountUser) {
        if (email === 'maphanga1sp@gmail.com') return false;
        await db.insert(users).values({
          email,
          name: user.name,
          passwordHash: null,
          role: 'customer',
        }).onConflictDoNothing();
        [accountUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      }
            if (!accountUser) throw new Error('Unable to create the Google customer account');

     if (!accountUser.emailVerified) {
       await db
         .update(users)
        .set({ emailVerified: new Date() })
        .where(eq(users.id, accountUser.id));
     }

      user.id = accountUser.id;
      Object.assign(user, { role: accountUser.role });
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = (user as { role?: string }).role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        Object.assign(session.user, { id: token.sub, role: token.role as string });
      }
      return session;
    },
  },
});