from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..dependencies import get_current_user
from ..models import CartItem, Product, User
from ..schemas import CartItemCreate, CartItemOut, CartItemUpdate, CartOut

router = APIRouter(prefix="/cart", tags=["cart"])


def _item_out(item: CartItem, product: Product) -> CartItemOut:
    return CartItemOut(
        id=item.id,
        product_id=item.product_id,
        name=product.name,
        price=product.price,
        image_url=product.image_url,
        quantity=item.quantity,
        subtotal=product.price * item.quantity,
        stock=product.stock,
    )


def _cart_for(db: Session, user_id: int) -> CartOut:
    rows = (
        db.query(CartItem, Product)
        .join(Product, CartItem.product_id == Product.id)
        .filter(CartItem.user_id == user_id)
        .order_by(CartItem.id)
        .all()
    )
    items = [_item_out(item, product) for item, product in rows]
    return CartOut(items=items, total=sum(i.subtotal for i in items))


@router.get("", response_model=CartOut)
def get_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _cart_for(db, user.id)


@router.post("/items", response_model=CartItemOut, status_code=status.HTTP_201_CREATED)
def add_item(
    data: CartItemCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = (
        db.query(Product)
        .filter(Product.id == data.product_id, Product.is_active.is_(True))
        .first()
    )
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
        )
    existing = (
        db.query(CartItem)
        .filter(CartItem.user_id == user.id, CartItem.product_id == data.product_id)
        .first()
    )
    new_qty = data.quantity + (existing.quantity if existing else 0)
    if new_qty > product.stock:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only {product.stock} in stock",
        )
    if existing:
        existing.quantity = new_qty
        item = existing
    else:
        item = CartItem(user_id=user.id, product_id=data.product_id, quantity=data.quantity)
        db.add(item)
    db.commit()
    db.refresh(item)
    return _item_out(item, product)


@router.put("/items/{item_id}", response_model=CartItemOut)
def update_item(
    item_id: int,
    data: CartItemUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(CartItem)
        .filter(CartItem.id == item_id, CartItem.user_id == user.id)
        .first()
    )
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found"
        )
    if data.quantity == 0:
        # 0 means "remove" - return the item as it was, with quantity 0.
        product_id = item.product_id
        db.delete(item)
        db.commit()
        product = db.query(Product).filter(Product.id == product_id).first()
        if product is None:
            return CartItemOut(
                id=item_id,
                product_id=product_id,
                name="",
                price=0,
                image_url=None,
                quantity=0,
                subtotal=0,
                stock=0,
            )
        return CartItemOut(
            id=item_id,
            product_id=product_id,
            name=product.name,
            price=product.price,
            image_url=product.image_url,
            quantity=0,
            subtotal=0,
            stock=product.stock,
        )
    product = db.query(Product).filter(Product.id == item.product_id).first()
    if product is None or not product.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
        )
    if data.quantity > product.stock:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only {product.stock} in stock",
        )
    item.quantity = data.quantity
    db.commit()
    db.refresh(item)
    return _item_out(item, product)


@router.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(
    item_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = (
        db.query(CartItem)
        .filter(CartItem.id == item_id, CartItem.user_id == user.id)
        .first()
    )
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found"
        )
    db.delete(item)
    db.commit()
    return None


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(CartItem).filter(CartItem.user_id == user.id).delete()
    db.commit()
    return None
