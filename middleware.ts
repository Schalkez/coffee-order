import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from './lib/auth';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Phân loại các route cần bảo vệ
  const isAdminRoute =
    pathname.startsWith('/admin') && !pathname.startsWith('/admin/login');
  const isApiUpload = pathname.startsWith('/api/upload');
  const isApiTables = pathname.startsWith('/api/tables');

  // Đối với menu và orders: bảo vệ các request thay đổi dữ liệu, GET công khai cho client
  const isApiMenuAdmin =
    pathname.startsWith('/api/menu') && req.method !== 'GET';
  const isApiOrdersAdmin =
    pathname.startsWith('/api/orders') && req.method !== 'POST'; // POST là gửi đơn từ client
  const isApiMediaAdmin =
    pathname.startsWith('/api/media') && req.method !== 'GET';

  const requiresAuth =
    isAdminRoute ||
    isApiUpload ||
    isApiTables ||
    isApiMenuAdmin ||
    isApiOrdersAdmin ||
    isApiMediaAdmin;

  if (requiresAuth) {
    const sessionCookie = req.cookies.get('admin_session');

    // Kiểm tra token có hợp lệ không
    const isValid = sessionCookie
      ? await verifyToken(sessionCookie.value)
      : false;

    if (!isValid) {
      if (isAdminRoute) {
        // Nếu là truy cập trang giao diện, chuyển hướng về trang login
        const loginUrl = new URL('/admin/login', req.url);
        return NextResponse.redirect(loginUrl);
      } else {
        // Nếu là truy cập API, trả về lỗi 401 Unauthorized
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }
  }

  // Nếu đã đăng nhập mà cố vào trang login thì chuyển thẳng vào /admin
  if (pathname === '/admin/login') {
    const sessionCookie = req.cookies.get('admin_session');
    const isValid = sessionCookie
      ? await verifyToken(sessionCookie.value)
      : false;

    if (isValid) {
      const adminUrl = new URL('/admin', req.url);
      return NextResponse.redirect(adminUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/:path*'],
};
