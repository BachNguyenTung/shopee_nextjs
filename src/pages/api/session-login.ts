import type { NextApiRequest, NextApiResponse } from 'next';
import Cors from 'cors';
import { adminAuth } from '@/configs/firebase-admin';
import { isRemembered, REMEMBER_ME_COOKIE, SESSION_MAX_AGE_SECONDS } from '@/lib/rememberMe';

const cors = Cors({
  origin: [
    'http://localhost:3000',
    'https://shopee-nextjs-ecru.vercel.app'
  ],
  credentials: true,
});

function runMiddleware(req: NextApiRequest, res: NextApiResponse, fn: Function) {
  return new Promise((resolve, reject) => {
    fn(req, res, (result: any) => {
      if (result instanceof Error) {
        return reject(result)
      }
      return resolve(result)
    })
  })
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await runMiddleware(req, res, cors);
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const isProduction = process.env.NODE_ENV === 'production';
  const { idToken, csrfToken } = req.body;
  const csrfTokenCookie = req.cookies.csrfToken;
  if (!csrfTokenCookie || csrfTokenCookie !== csrfToken) {
    return res.status(401).json('CSRF token mismatch');
  }
  try {
    // Verify the ID token and check if the user is signed in recently to create session
    // const decodedIdToken = await adminAuth.verifyIdToken(idToken);
    // if (new Date().getTime() / 1000 - decodedIdToken.auth_time >= 5 * 60) {
    //   return res.status(401).json('Recent sign in required!');
    // }
    const expiresIn = SESSION_MAX_AGE_SECONDS * 1000;
    const sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn });
    // Without "Ghi nhớ đăng nhập" the cookie gets no Max-Age, so the browser drops it on close
    const remember = isRemembered(req.cookies[REMEMBER_ME_COOKIE]);
    const maxAge = remember ? ` Max-Age=${SESSION_MAX_AGE_SECONDS};` : '';
    res.setHeader('Set-Cookie', `session=${sessionCookie};${maxAge} Path=/; HttpOnly; Secure=${isProduction}; SameSite=${isProduction ? 'Strict' : 'Lax'}; Domain=${isProduction ? '.shopee-nextjs-ecru.vercel.app' : 'localhost'}`);
    res.status(200).json({ status: 'success' });
  } catch (error) {
    console.error('session-login failed:', error);
    res.status(401).json('Authentication failed');
  }
}
