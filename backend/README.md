# RTub Backend

Django REST Framework backend for RTub video hosting platform.

## Setup

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run migrations:
```bash
python manage.py makemigrations
python manage.py migrate
```

5. Create admin user:
```bash
python manage.py create_admin
```

Admin credentials:
- Email: rtub@mail.ru
- Password: rtub2!1

6. Run server:
```bash
python manage.py runserver
```

## API Endpoints

All API endpoints are under `/api-rtub/`:

- `POST /api-rtub/registration` - User registration
- `POST /api-rtub/authorization` - User login
- `GET /api-rtub/logout` - Logout (requires auth)
- `GET /api-rtub/me` - Get current user info (requires auth)
- `GET /api-rtub/channels/{nickname}` - Get channel info
- `POST /api-rtub/channels/{nickname}` - Support author (requires auth)
- `GET /api-rtub/videos` - List videos (with filtering/pagination)
- `POST /api-rtub/videos` - Create video (requires auth)
- `GET /api-rtub/videos/{video_id}` - Get video details
- `PATCH /api-rtub/videos/{video_id}` - Update video (requires auth, owner only)
- `DELETE /api-rtub/videos/{video_id}` - Delete video (requires auth, owner only)
- `POST /api-rtub/payment-webhook` - Payment webhook

## Admin Panel

Access admin panel at `/rtub_admin/`

- Login page: `/rtub_admin/`
- Video moderation: `/rtub_admin/videos/`

## Authentication

API uses Bearer token authentication:
```
Authorization: Bearer {token}
```

## Payment Service

The payment service URL is configured in `rtub/settings.py`:
```python
PAYMENT_SERVICE_URL = 'http://127.0.0.1:8081/api/payments'
```

Make sure the payment service is running on port 8081.

