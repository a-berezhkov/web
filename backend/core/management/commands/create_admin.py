from django.core.management.base import BaseCommand
from core.models import User
from datetime import date
from dateutil.relativedelta import relativedelta


class Command(BaseCommand):
    help = 'Create admin user with credentials: rtub@mail.ru / rtub2!1'

    def handle(self, *args, **options):
        email = 'rtub@mail.ru'
        password = 'rtub2!1'
        
        # Calculate birthdate for 18+ years old
        birthdate = date.today() - relativedelta(years=25)
        
        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                'nickname': 'admin_rtub',
                'birthdate': birthdate,
                'is_admin': True
            }
        )
        
        if created:
            user.set_password(password)
            user.save()
            self.stdout.write(self.style.SUCCESS(f'Admin user created successfully: {email}'))
        else:
            user.set_password(password)
            user.is_admin = True
            user.save()
            self.stdout.write(self.style.SUCCESS(f'Admin user updated successfully: {email}'))

