from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..dependencies import get_current_admin, get_current_user
from ..models import CartItem, Order, OrderItem, OrderStatusHistory, Product, User
from ..schemas import (
    OrderCreate,
    OrderItemOut,
    OrderOut,
    OrderStatusHistoryOut,
    OrderStatusUpdate,
)

router = APIRouter(prefix="/orders", tags=["orders"])


def _history_of(db: Session, order_id: int) -> list[OrderStatusHistory]:
    return (
        db.query(OrderStatusHistory)
        .filter(OrderStatusHistory.order_id == order_id)
        .order_by(OrderStatusHistory.id)
        .all()
    )


def _order_out(
    order: Order, items: list[OrderItem], history: list[OrderStatusHistory] | None = None
) -> OrderOut:
    return OrderOut(
        id=order.id,
        user_id=order.user_id,
        customer_name=order.user.name if order.user else None,
        total=order.total,
        status=order.status,
        address=order.address,
        phone=order.phone,
        payment_method=order.payment_method,
        created_at=order.created_at,
        items=[
            OrderItemOut(
                id=i.id,
                product_id=i.product_id,
                name=i.name,
                price=i.price,
                quantity=i.quantity,
                subtotal=i.price * i.quantity,
            )
            for i in items
        ],
        history=[
            OrderStatusHistoryOut(status=h.status, created_at=h.created_at)
            for h in (history or [])
        ],
    )


def _items_of(db: Session, order_id: int) -> list[OrderItem]:
    return (
        db.query(OrderItem)
        .filter(OrderItem.order_id == order_id)
        .order_by(OrderItem.id)
        .all()
    )


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order(
    data: OrderCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(CartItem, Product)
        .join(Product, CartItem.product_id == Product.id)
        .filter(CartItem.user_id == user.id)
        .order_by(CartItem.id)
        .all()
    )
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Cart is empty"
        )
    for item, product in rows:
        if not product.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{product.name} is no longer available",
            )
        if item.quantity > product.stock:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Only {product.stock} of {product.name} in stock",
            )

    user.name = data.customer_name.strip()
    total = sum(product.price * item.quantity for item, product in rows)
    order = Order(
        user_id=user.id,
        total=total,
        status="Pending",
        address=data.address,
        phone=data.phone,
        payment_method=data.payment_method,
    )
    db.add(order)
    db.flush()  # get order.id before inserting items
    db.add(OrderStatusHistory(order_id=order.id, status="Pending"))
    items: list[OrderItem] = []
    for item, product in rows:
        product.stock -= item.quantity
        order_item = OrderItem(
            order_id=order.id,
            product_id=product.id,
            name=product.name,
            price=product.price,
            quantity=item.quantity,
        )
        db.add(order_item)
        items.append(order_item)
    db.query(CartItem).filter(CartItem.user_id == user.id).delete()
    db.commit()
    db.refresh(order)
    for i in items:
        db.refresh(i)
    return _order_out(order, items, _history_of(db, order.id))


@router.get("/me", response_model=list[OrderOut])
def my_orders(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    orders = (
        db.query(Order)
        .filter(Order.user_id == user.id)
        .order_by(Order.created_at.desc(), Order.id.desc())
        .all()
    )
    return [_order_out(o, _items_of(db, o.id), _history_of(db, o.id)) for o in orders]


@router.get("", response_model=list[OrderOut])
def all_orders(
    admin: User = Depends(get_current_admin), db: Session = Depends(get_db)
):
    orders = (
        db.query(Order).order_by(Order.created_at.desc(), Order.id.desc()).all()
    )
    return [_order_out(o, _items_of(db, o.id), _history_of(db, o.id)) for o in orders]


@router.get("/{order_id}", response_model=OrderOut)
def get_order(
    order_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
        )
    if order.user_id != user.id and user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Not your order"
        )
    return _order_out(order, _items_of(db, order.id), _history_of(db, order.id))


@router.patch("/{order_id}/status", response_model=OrderOut)
def update_status(
    order_id: int,
    data: OrderStatusUpdate,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
        )
    # Status only moves forward: a passed step cannot be undone.
    flow = ["Pending", "Processing", "Shipped", "Delivered"]
    if order.status in ("Delivered", "Cancelled") and data.status != order.status:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Order is already {order.status} and cannot be changed",
        )
    if (
        data.status != "Cancelled"
        and order.status in flow
        and flow.index(data.status) < flow.index(order.status)
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Order status cannot go back to a previous step",
        )
    if order.status != data.status:
        order.status = data.status
        db.add(OrderStatusHistory(order_id=order.id, status=data.status))
    db.commit()
    db.refresh(order)
    return _order_out(order, _items_of(db, order.id), _history_of(db, order.id))
