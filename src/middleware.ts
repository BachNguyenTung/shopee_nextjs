import { NextRequest, NextResponse } from 'next/server'
import { cookies } from "next/headers";

const authPage = ["/register", '/login']
const protectedPage = ['/account', '/checkout']

// Same attributes as /api/session-login, or the browser keeps the original cookie
const clearSessionCookie = (response: NextResponse) => {
  const isProduction = process.env.NODE_ENV === 'production';
  response.cookies.set('session', '', {
    maxAge: 0,
    path: '/',
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    domain: isProduction ? '.shopee-nextjs-ecru.vercel.app' : 'localhost',
  });
};

// This function can be marked `async` if using `await` inside
export async function middleware(request: NextRequest) {
  const isAuthenticated = (await cookies()).get('session');
  const pathname = request.nextUrl.pathname;

  const isAuthPage = authPage.some((path) =>
    pathname.startsWith(path)
  );
  const isProtectedPage = protectedPage.some((path) =>
    pathname.startsWith(path)
  );

  if (isAuthenticated) {
    // Redirect authenticated users away from auth pages
    if (isAuthPage) {
      return NextResponse.redirect(new URL("/", request.nextUrl));
    }

    if (isProtectedPage) {
      // Must be awaited: a redirect returned from .then() never reaches the browser
      const profile = await fetch(new URL("/api/profile", request.nextUrl), {
        headers: { cookie: `session=${isAuthenticated.value}` },
      }).catch((reason) => {
        console.error("Error fetching profile:", reason);
        return null;
      });

      if (!profile?.ok) {
        const response = NextResponse.redirect(new URL("/login", request.nextUrl));
        // Drop a rejected session, otherwise /login would bounce the user back to "/"
        if (profile?.status === 401) {
          clearSessionCookie(response);
        }
        return response;
      }
    }
    // Allow access to main or other pages (if required)
    return NextResponse.next();
  }

  // Redirect unauthenticated users trying to access protected pages
  if (isProtectedPage) {
    return NextResponse.redirect(new URL("/login", request.nextUrl));
  }

  // Allow unauthenticated users to access public pages, including "/"
  return NextResponse.next();
}

// See "Matching Paths" below to learn more
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     * - manifest.webmanifest, images/, img/ (your static asset folders)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest|images/|img/|sitemap.xml|robots.txt).*)',
  ],
}
