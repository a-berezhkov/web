from rest_framework.pagination import PageNumberPagination


class CustomPagination(PageNumberPagination):
    page_size = 10


class ChannelPagination(PageNumberPagination):
    page_size = 12

