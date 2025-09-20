# Mork Masters Deployment Guide

This guide provides instructions for deploying the Mork Masters card game application.

---

# دليل نشر لعبة مورك ماسترز

يوفر هذا الدليل تعليمات خطوة بخطوة لنشر تطبيق لعبة الورق مورك ماسترز.

## المتطلبات الأساسية

- Node.js الإصدار 18 أو أحدث
- Git مثبت على النظام
- حساب Vercel (لنشر الواجهة الأمامية)
- حساب Railway أو Fly.io (لنشر الخادم الخلفي)
- حساب GitHub (اختياري، للنشر التلقائي)

## التطوير المحلي

### الخطوة 1: استنساخ المشروع
```bash
git clone <repository-url>
cd mork-masters
```

### الخطوة 2: تثبيت التبعيات
```bash
npm install
```

### الخطوة 3: إعداد قاعدة البيانات
```bash
npm run prisma:generate
npm run prisma:push
```

### الخطوة 4: تشغيل خادم التطوير
```bash
npm run dev:all
```

### الخطوة 5: فتح التطبيق
افتح [http://localhost:3000](http://localhost:3000) في المتصفح.

## نشر الواجهة الأمامية (Vercel)

### الخطوة 1: رفع الكود إلى GitHub
ارفع الكود الخاص بك إلى مستودع GitHub.

### الخطوة 2: إنشاء مشروع جديد في Vercel
1. سجل الدخول إلى [Vercel](https://vercel.com)
2. انقر على "New Project"
3. اختر مستودع GitHub الخاص بك

### الخطوة 3: تكوين متغيرات البيئة
أضف المتغيرات التالية:
- `DATABASE_URL`: رابط الاتصال بقاعدة البيانات
- `NEXT_PUBLIC_SOCKET_SERVER_URL`: رابط الخادم الخلفي

### الخطوة 4: نشر المشروع
انقر على "Deploy" لنشر المشروع.

## نشر الخادم الخلفي (Railway)

### الخطوة 1: إنشاء مشروع جديد في Railway
1. سجل الدخول إلى [Railway](https://railway.app)
2. انقر على "New Project"
3. اختر "Deploy from GitHub repo"

### الخطوة 2: تكوين متغيرات البيئة
أضف المتغيرات التالية:
- `DATABASE_URL`: رابط الاتصال بقاعدة البيانات
- `PORT`: 3001 (أو المنفذ المفضل لديك)

### الخطوة 3: إضافة قاعدة بيانات PostgreSQL
1. انقر على "Add Service"
2. اختر "PostgreSQL"
3. انتظر حتى يتم إنشاء قاعدة البيانات

### الخطوة 4: نشر المشروع
سيتم نشر المشروع تلقائياً بعد التكوين.

## نشر الخادم الخلفي (Fly.io)

### الخطوة 1: تثبيت Fly CLI
```bash
curl -L https://fly.io/install.sh | sh
```

### الخطوة 2: تسجيل الدخول
```bash
fly auth login
```

### الخطوة 3: إنشاء تطبيق جديد
```bash
fly launch
```

### الخطوة 4: تكوين متغيرات البيئة
```bash
fly secrets set DATABASE_URL="your-database-url"
fly secrets set PORT="3001"
```

### الخطوة 5: نشر التطبيق
```bash
fly deploy
```

## إعداد قاعدة البيانات للإنتاج

### الخطوة 1: تحديث schema.prisma
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

### الخطوة 2: توليد Prisma client
```bash
npm run prisma:generate
```

### الخطوة 3: نشر مخطط قاعدة البيانات
```bash
npx prisma migrate deploy
```

## النشر التلقائي (CI/CD)

### الخطوة 1: إعداد GitHub Actions
1. أنشئ ملف `.github/workflows/test.yml` لتشغيل الاختبارات
2. أنشئ ملف `.github/workflows/deploy.yml` للنشر التلقائي

### الخطوة 2: تكوين الأسرار
أضف الأسرار اللازمة في إعدادات مستودع GitHub.

## المراقبة والسجلات

### للواجهة الأمامية:
استخدم Vercel Analytics للمراقبة.

### للخادم الخلفي:
- استخدم سجلات Railway المدمجة
- استخدم سجلات Fly.io المدمجة
- فكر في استخدام خدمة خارجية مثل Sentry

## التوسع

عند نمو قاعدة المستخدمين، فكر في:

### توسع قاعدة البيانات:
- استخدم تجميع الاتصالات
- أضف فهارس للحقول المستعلمة بكثرة

### توسع خادم WebSocket:
- استخدم Redis للتواصل بين الخوادم المتعددة
- نفذ جلسات ثابتة لاتصالات WebSocket

### توسع الواجهة الأمامية:
- استخدم CDN للملفات الثابتة
- نفذ استراتيجيات التخزين المؤقت

---

## Prerequisites

- Node.js 18+ installed
- Git installed
- Vercel account (for frontend deployment)
- Railway or Fly.io account (for backend deployment)
- GitHub account (optional, for CI/CD)

## Local Development

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd mork-masters
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up the database:
   ```bash
   npm run prisma:generate
   npm run prisma:push
   ```

4. Start the development server:
   ```bash
   npm run dev:all
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Frontend Deployment (Vercel)

1. Push your code to a GitHub repository.

2. Log in to [Vercel](https://vercel.com) and create a new project.

3. Import your GitHub repository.

4. Configure the following environment variables:
   - `DATABASE_URL`: Your database connection string
   - `NEXT_PUBLIC_SOCKET_SERVER_URL`: URL of your backend server

5. Deploy the project.

## Backend Deployment (Railway)

1. Log in to [Railway](https://railway.app) and create a new project.

2. Import your GitHub repository.

3. Configure the following environment variables:
   - `DATABASE_URL`: Your database connection string
   - `PORT`: 3001 (or your preferred port)

4. Add a PostgreSQL database service to your project.

5. Deploy the project.

## Backend Deployment (Fly.io)

1. Install the Fly CLI:
   ```bash
   curl -L https://fly.io/install.sh | sh
   ```

2. Log in to Fly.io:
   ```bash
   fly auth login
   ```

3. Create a new app:
   ```bash
   fly launch
   ```

4. Configure the following environment variables:
   ```bash
   fly secrets set DATABASE_URL="your-database-url"
   fly secrets set PORT="3001"
   ```

5. Deploy the app:
   ```bash
   fly deploy
   ```

## Database Setup

For production, it's recommended to use a managed PostgreSQL database:

1. Update the `schema.prisma` file to use PostgreSQL:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```

2. Generate the Prisma client:
   ```bash
   npm run prisma:generate
   ```

3. Deploy the database schema:
   ```bash
   npx prisma migrate deploy
   ```

## Continuous Integration/Continuous Deployment (CI/CD)

1. Set up GitHub Actions for automated testing:
   - Create a `.github/workflows/test.yml` file for running tests on pull requests.
   - Create a `.github/workflows/deploy.yml` file for deploying to Vercel and Railway/Fly.io on merges to the main branch.

2. Configure the necessary secrets in your GitHub repository settings.

## Monitoring and Logging

1. Set up monitoring using Vercel Analytics for the frontend.

2. For the backend, consider using:
   - Railway's built-in logs
   - Fly.io's built-in logs
   - A third-party service like Sentry or LogRocket

## Scaling

As your user base grows, consider:

1. Scaling the database:
   - Use connection pooling
   - Add indexes for frequently queried fields
   - Consider sharding for very large datasets

2. Scaling the WebSocket server:
   - Use Redis for pub/sub across multiple instances
   - Implement sticky sessions for WebSocket connections

3. Scaling the frontend:
   - Use a CDN for static assets
   - Implement caching strategies
   - Consider server-side rendering for improved performance