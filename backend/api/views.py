from rest_framework import viewsets, status, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny, BasePermission, SAFE_METHODS, IsAdminUser
from rest_framework.authtoken.models import Token
from rest_framework.authtoken.views import ObtainAuthToken
from django.contrib.auth.models import User
from django.db.models import Sum, F

class IsWarehouseWriteOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return request.user and request.user.is_authenticated
        if not (request.user and request.user.is_authenticated):
            return False
        try:
            role = request.user.profile.role
        except Exception:
            role = 'Administrator' if request.user.is_staff else 'Operator'
        return role in ['Administrator', 'Warehouse Manager']

class IsProductWriteOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return request.user and request.user.is_authenticated
        if not (request.user and request.user.is_authenticated):
            return False
        try:
            role = request.user.profile.role
        except Exception:
            role = 'Administrator' if request.user.is_staff else 'Operator'
        return role in ['Administrator', 'Inventory Manager']

class IsSupplierWriteOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return request.user and request.user.is_authenticated
        if not (request.user and request.user.is_authenticated):
            return False
        try:
            role = request.user.profile.role
        except Exception:
            role = 'Administrator' if request.user.is_staff else 'Operator'
        return role in ['Administrator', 'Purchase/Procurement Manager', 'Purchase Manager']

from .models import Warehouse, Product, Supplier, ActivityLog, ContactMessage, Company
from .serializers import (
    UserSerializer, RegisterSerializer, WarehouseSerializer, 
    ProductSerializer, SupplierSerializer, ActivityLogSerializer, 
    ContactMessageSerializer, CompanySerializer
)

# HELPER: Log activity to database
def log_activity(activity_type, message, user_obj):
    username = 'System'
    company_obj = None
    if user_obj and not user_obj.is_anonymous:
        full_name = user_obj.get_full_name()
        username = full_name if full_name else user_obj.username
        try:
            company_obj = user_obj.profile.company
        except Exception:
            pass
    ActivityLog.objects.create(type=activity_type, message=message, user=username, company=company_obj)


# AUTH: Register Endpoint
class RegisterView(generics.GenericAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, created = Token.objects.get_or_create(user=user)
        
        # Log signup activity
        log_activity('signup', f"New account registered for {user.get_full_name() or user.username}", user)

        return Response({
            "user": UserSerializer(user, context=self.get_serializer_context()).data,
            "token": token.key
        }, status=status.HTTP_201_CREATED)


# AUTH: Login Endpoint
class LoginView(ObtainAuthToken):
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.serializer_class(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        token, created = Token.objects.get_or_create(user=user)
        
        # Log login activity
        log_activity('login', f"{user.get_full_name() or user.username} logged in successfully", user)

        return Response({
            "user": UserSerializer(user).data,
            "token": token.key
        })


# AUTH: Logout Endpoint
class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        try:
            request.user.auth_token.delete()
            log_activity('logout', f"{request.user.get_full_name() or request.user.username} logged out", request.user)
            return Response({"detail": "Successfully logged out."}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)


# AUTH: User Accounts List View
class UserListView(generics.ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        try:
            role = user.profile.role
            company = user.profile.company
        except Exception:
            role = 'Administrator' if user.is_staff else 'Operator'
            company = None

        if role in ['Administrator', 'Warehouse Manager', 'Inventory Manager', 'Finance', 'Sales Executive']:
            return User.objects.all().order_by('-date_joined')
        return User.objects.filter(profile__company=company).order_by('-date_joined')


class WarehouseViewSet(viewsets.ModelViewSet):
    serializer_class = WarehouseSerializer
    permission_classes = [IsWarehouseWriteOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        try:
            role = user.profile.role
            company = user.profile.company
        except Exception:
            role = 'Administrator' if user.is_staff else 'Operator'
            company = None

        if role in ['Administrator', 'Warehouse Manager', 'Inventory Manager', 'Finance', 'Sales Executive']:
            return Warehouse.objects.all()
        return Warehouse.objects.filter(company=company)

    def perform_create(self, serializer):
        if serializer.validated_data.get('company'):
            wh = serializer.save()
        else:
            try:
                company = self.request.user.profile.company
            except Exception:
                company = None
            wh = serializer.save(company=company)
        log_activity('warehouse_update', f"Initialized new warehouse hub: {wh.name}", self.request.user)

    def perform_update(self, serializer):
        wh = serializer.save()
        log_activity('warehouse_update', f"Updated warehouse settings for hub: {wh.name}", self.request.user)

    def perform_destroy(self, instance):
        if instance.products.exists():
            raise serializers.ValidationError("Cannot delete warehouse. Products are currently mapped to it.")
        
        name = instance.name
        instance.delete()
        log_activity('logout', f"Deleted warehouse hub: {name}", self.request.user)


# CRUD: Products ViewSet
class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [IsProductWriteOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        try:
            role = user.profile.role
            company = user.profile.company
        except Exception:
            role = 'Administrator' if user.is_staff else 'Operator'
            company = None

        if role in ['Administrator', 'Warehouse Manager', 'Inventory Manager', 'Finance', 'Sales Executive']:
            return Product.objects.all()
        return Product.objects.filter(company=company)

    def perform_create(self, serializer):
        if serializer.validated_data.get('company'):
            prod = serializer.save()
        else:
            try:
                company = self.request.user.profile.company
            except Exception:
                company = None
            prod = serializer.save(company=company)
        log_activity('product_add', f"Created product SKU: {prod.sku} ({prod.name})", self.request.user)

    def perform_update(self, serializer):
        original_prod = Product.objects.get(pk=serializer.instance.pk)
        original_stock = original_prod.stock
        
        prod = serializer.save()
        
        if original_stock != prod.stock:
            log_activity('stock_update', f"Updated stock for SKU: {prod.sku} from {original_stock} to {prod.stock}", self.request.user)
        else:
            log_activity('stock_update', f"Updated configuration settings for SKU: {prod.sku}", self.request.user)

    def perform_destroy(self, instance):
        sku = instance.sku
        name = instance.name
        instance.delete()
        log_activity('logout', f"Deleted product SKU: {sku} ({name}) from database", self.request.user)


# CRUD: Suppliers ViewSet
class SupplierViewSet(viewsets.ModelViewSet):
    serializer_class = SupplierSerializer
    permission_classes = [IsSupplierWriteOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        try:
            role = user.profile.role
            company = user.profile.company
        except Exception:
            role = 'Administrator' if user.is_staff else 'Operator'
            company = None

        if role in ['Administrator', 'Warehouse Manager', 'Inventory Manager', 'Finance', 'Sales Executive']:
            return Supplier.objects.all()
        return Supplier.objects.filter(company=company)

    def perform_create(self, serializer):
        if serializer.validated_data.get('company'):
            sup = serializer.save()
        else:
            try:
                company = self.request.user.profile.company
            except Exception:
                company = None
            sup = serializer.save(company=company)
        log_activity('supplier_add', f"Registered new supplier partnership: {sup.name}", self.request.user)

    def perform_update(self, serializer):
        sup = serializer.save()
        log_activity('supplier_add', f"Modified parameters for partner: {sup.name}", self.request.user)

    def perform_destroy(self, instance):
        name = instance.name
        instance.delete()
        log_activity('logout', f"Terminated supplier partnership: {name}", self.request.user)


# CRUD: ActivityLog ViewSet
class ActivityLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ActivityLogSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        try:
            role = user.profile.role
            company = user.profile.company
        except Exception:
            role = 'Administrator' if user.is_staff else 'Operator'
            company = None

        if role in ['Administrator', 'Warehouse Manager', 'Inventory Manager', 'Finance', 'Sales Executive']:
            return ActivityLog.objects.all().order_by('-created_at')
        return ActivityLog.objects.filter(company=company).order_by('-created_at')


# CRUD: ContactMessage ViewSet
class ContactMessageViewSet(viewsets.ModelViewSet):
    queryset = ContactMessage.objects.all().order_by('-date')
    serializer_class = ContactMessageSerializer

    def get_permissions(self):
        if self.action == 'create':
            return [AllowAny()]
        return [IsAuthenticated(), IsAdminUser()]

    def perform_create(self, serializer):
        msg = serializer.save()
        # Contact query comes from public site (no logged-in user context in request)
        ActivityLog.objects.create(
            type='supplier_add', # generic icon helper
            message=f"Received contact query from {msg.name} ({msg.company or 'Individual'})",
            user=msg.name
        )


# API: Dashboard Metrics Endpoint
class DashboardMetricsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        user = request.user
        try:
            role = user.profile.role
            company = user.profile.company
        except Exception:
            role = 'Administrator' if user.is_staff else 'Operator'
            company = None

        if role in ['Administrator', 'Warehouse Manager', 'Inventory Manager', 'Finance', 'Sales Executive']:
            products = Product.objects.all()
            warehouses = Warehouse.objects.all()
            activities = ActivityLog.objects.all().order_by('-created_at')[:5]
        else:
            products = Product.objects.filter(company=company)
            warehouses = Warehouse.objects.filter(company=company)
            activities = ActivityLog.objects.filter(company=company).order_by('-created_at')[:5]

        sku_count = products.count()
        shortage_count = 0
        low_stock_products = []
        for p in products:
            if p.stock <= p.reorder_point:
                shortage_count += 1
                low_stock_products.append(ProductSerializer(p).data)

        total_value = sum(p.stock * p.price for p in products)
        warehouse_count = warehouses.count()

        category_chart = {}
        for p in products:
            if p.category not in category_chart:
                category_chart[p.category] = 0.0
            category_chart[p.category] += p.stock * p.price

        return Response({
            "metrics": {
                "sku_count": sku_count,
                "shortage_count": shortage_count,
                "total_value": total_value,
                "warehouse_count": warehouse_count
            },
            "activities": ActivityLogSerializer(activities, many=True).data,
            "low_stock_products": low_stock_products,
            "category_chart": category_chart
        })


# CRUD: Company ViewSet
class CompanyViewSet(viewsets.ModelViewSet):
    queryset = Company.objects.all().order_by('name')
    serializer_class = CompanySerializer
    permission_classes = [IsAuthenticated]
