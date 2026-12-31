
import React, { createContext, useContext, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Link, useParams } from "react-router-dom";
import "./App.css";

const CartContext = createContext();

function useCart() {
  return useContext(CartContext);
}

// Cart Context
function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("cart")) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  function add(product) {
    setCart(old => {
      const found = old.find(p => p.id === product.id);
      return found
        ? old.map(p => p.id === product.id ? { ...p, qty: p.qty + 1 } : p)
        : [...old, { ...product, qty: 1 }];
    });
  }

  function change(id, value) {
    setCart(old => old.map(p =>
      p.id === id ? { ...p, qty: p.qty + value } : p
    ).filter(p => p.qty > 0));
  }

  function remove(id) {
    setCart(old => old.filter(p => p.id !== id));
  }

  return (
    <CartContext.Provider value={{ cart, add, change, remove }}>
      {children}
    </CartContext.Provider>
  );
}

// Navigation
function Navbar() {
  const { cart } = useCart();
  const count = cart.reduce((sum, p) => sum + p.qty, 0);

  return (
    <nav>
      <Link to="/" className="logo">MyStore</Link>
      <Link to="/">Home</Link>
      <Link to="/cart">Cart ({count})</Link>
    </nav>
  );
}

// Home page
function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { add } = useCart();

  useEffect(() => {
    async function getProducts() {
      try {
        const [p, c] = await Promise.all([
          fetch("https://fakestoreapi.com/products"),
          fetch("https://fakestoreapi.com/products/categories")
        ]);

        if (!p.ok || !c.ok) throw new Error("Unable to load products.");

        setProducts(await p.json());
        setCategories(await c.json());
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    getProducts();
  }, []);

  let result = products.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) &&
    (category === "all" || p.category === category)
  );

  if (sort === "low") result.sort((a, b) => a.price - b.price);
  if (sort === "high") result.sort((a, b) => b.price - a.price);

  if (loading) return <h2 className="message">Loading products...</h2>;
  if (error) return <h2 className="message">{error} <button onClick={() => window.location.reload()}>Retry</button></h2>;

  return (
    <main>
      <h1>Our Products</h1>

      <div className="filters">
        <input
          placeholder="Search products..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <select value={category} onChange={e => setCategory(e.target.value)}>
          <option value="all">All Categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <select value={sort} onChange={e => setSort(e.target.value)}>
          <option value="">Sort By</option>
          <option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option>
        </select>
      </div>

      <div className="products">
        {result.map(p => (
          <div className="card" key={p.id}>
            <img src={p.image} alt={p.title} />
            <h3>{p.title}</h3>
            <p>₹{p.price.toFixed(2)}</p>
            <p>⭐ {p.rating.rate} ({p.rating.count})</p>
            <Link to={`/product/${p.id}`}>View Details</Link>
            <button onClick={() => add(p)}>Add to Cart</button>
          </div>
        ))}
      </div>

      {result.length === 0 && <p className="message">No products found.</p>}
    </main>
  );
}

// Product details
function Details() {
  const { id } = useParams();
  const { add } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function getProduct() {
      try {
        const res = await fetch(`https://fakestoreapi.com/products/${id}`);
        if (!res.ok) throw new Error("Product not found.");
        setProduct(await res.json());
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    getProduct();
  }, [id]);

  if (loading) return <h2 className="message">Loading...</h2>;
  if (error) return <h2 className="message">{error}</h2>;

  return (
    <div className="details">
      <img src={product.image} alt={product.title} />
      <div>
        <h2>{product.title}</h2>
        <p>{product.description}</p>
        <p>Category: {product.category}</p>
        <p>Rating: ⭐ {product.rating.rate}</p>
        <h2>₹{product.price.toFixed(2)}</h2>
        <button onClick={() => add(product)}>Add to Cart</button>
        <Link to="/">Back to Home</Link>
      </div>
    </div>
  );
}

// Cart page
function Cart() {
  const { cart, change, remove } = useCart();
  const total = cart.reduce((sum, p) => sum + p.price * p.qty, 0);

  if (cart.length === 0) {
    return (
      <div className="message">
        <h2>Your cart is empty!</h2>
        <Link to="/">Continue Shopping</Link>
      </div>
    );
  }

  return (
    <main>
      <h1>Shopping Cart</h1>

      {cart.map(p => (
        <div className="cart-item" key={p.id}>
          <img src={p.image} alt={p.title} />
          <div>
            <h3>{p.title}</h3>
            <p>Price: ₹{p.price.toFixed(2)}</p>
            <p>Quantity: {p.qty}</p>
            <p>Item Total: ₹{(p.price * p.qty).toFixed(2)}</p>
            <button onClick={() => change(p.id, 1)}>+</button>
            <button onClick={() => change(p.id, -1)}>-</button>
            <button onClick={() => remove(p.id)}>Remove</button>
          </div>
        </div>
      ))}

      <h2 className="total">Grand Total: ₹{total.toFixed(2)}</h2>
      <Link to="/">Continue Shopping</Link>
    </main>
  );
}

// 404 page
function NotFound() {
  return (
    <div className="message">
      <h1>404 - Page Not Found</h1>
      <Link to="/">Go Home</Link>
    </div>
  );
}

// Main App
export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/product/:id" element={<Details />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}

