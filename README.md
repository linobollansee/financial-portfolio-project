# Financial Portfolio Project

A full-stack, scalable application designed to simulate financial portfolio management. This project serves as a showcase of modern web development architectures, combining a robust PHP-based REST API with a highly interactive, responsive React frontend.

## 🎯 Primary Goal & Design Philosophy
This project was engineered to simulate critical elements of a wealth management system:
- **Scalability & Performance**: Employs rapid API querying and asynchronous, optimistic UI updates via functional React logic.
- **Resilience**: Backed by a Symfony 8 skeleton, explicitly designed to act as a resilient data provider handling mock financial data mapping, trade processing, and strict CORS governance.
- **Clean Code Constraints**: Adheres to modern separation of concerns (MVC architecture in the backend; Component-based architecture in the frontend).

---

## 🏗️ Deep Dive Architecture

### 1. The Frontend (React / Vite)
Located inside `/frontend`, the user interface operates as an independent Single Page Application (SPA).
- **Core Technology**: Scaffolding was done via Vite for ultra-fast Hot Module Replacement (HMR) and highly optimized minified production builds.
- **State Management Strategy**:
  - Unidirectional data flow in `App.jsx`.
  - Uses `useState` to govern entire sub-systems: `portfolio` (holds global application state, balance, charts, etc.), `isTrading` (disables form actions during network payloads), and `tradeMessage`.
- **Data Visualization**: Charts are rendered dynamically using `Recharts`, drawing SVG components dynamically so they do not impact repaint performance as severely as Canvas.
- **Implementation Context**:
  When a user engages a trade, we immediately issue a network request and optimistically update the client balances via React setters to emulate zero-latency.

```jsx
// Exact mechanism for optimistic UI updates in App.jsx
fetch('http://localhost:8000/api/trade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
})
.then(res => res.json())
.then(data => {
    // ⬇️ Instant UI update bridging without requesting the entire payload
    setPortfolio(prev => {
        const valChange = tradeAction === 'BUY' ? Number(tradeAmount) : -Number(tradeAmount);
        return {
           ...prev,
           buyingPower: prev.buyingPower - valChange,
           assets: updatedAssetsMap, // Logic mapping new asset value
           recentTransactions: [newReceipt, ...prev.recentTransactions]
        };
    });
});
```

### 2. The Backend (PHP / Symfony 8)
Located inside `/backend`, the server handles request gating, and provides the "source of truth".
- **API Provisionging**: Handles routing via PHP 8 attributes (`#[Route]`).
- **NelmioCorsBundle Integration**: Protects the API. We've customized `config/packages/nelmio_cors.yaml` to accept preflight `OPTIONS` hooks from the React development server.
- **Mock Data Handling**: The `PortfolioController.php` acts as a mock ORM (simulating Doctrine), bridging hard-allocated JSON payload arrays with the frontend's consumption needs.

```php
// Creating a pure REST endpoint returning a JsonResponse object in Symfony
#[Route('/api/portfolio', name: 'api_portfolio', methods: ['GET'])]
public function index(): JsonResponse
{
    // The structured Mock Database response
    return $this->json([
        'balance' => 125000.50,
        'buyingPower' => 18400.00,
        'assets' => [ ... ],
        'chartData' => [ ... ]
    ]);
}
```

---

## 🚦 Local Development Instructions

Running the application requires you to boot up both servers simultaneously. Follow these exact steps to ensure they communicate without CORS restriction errors:

### 1. Boot the Application Backend
The Symfony CLI provides a wrapped HTTP engine specifically designed for this framework.
```bash
cd backend
composer install
# Run the Symfony Local Web Server
symfony server:start
```
*The backend will automatically seek to attach to `http://localhost:8000` or `127.0.0.1:8000`.*

### 2. Boot the Frontend Development Server
Leave the backend running, and open a new terminal at the project root for the frontend workspace:
```bash
cd frontend
npm install
npm run dev
```
*Vite will automatically mount to `http://localhost:5173`. Navigating to this address in your browser will boot the dashboard.*

---

## 🌐 Production & Online Deployment Strategy

Taking this application from an local state to a live environment involves separating the services.

### Phase A: Deploying the API (Heroku / Platform.sh)
Symfony runs exceptionally well on PaaS providers utilizing NGINX/Apache environments.
1. Initiate a Git instance directly inside the `backend` folder.
2. In the `backend` root, draft a `Procfile` indicating the server config:
   ```text
   web: vendor/bin/heroku-php-apache2 public/
   ```
3. Through the Heroku CLI, establish the project and hook the deployment up:
   ```bash
   heroku create my-financial-api
   heroku buildpacks:set heroku/php
   git add . && git commit -m "Initialize Backend API Deployment"
   git push heroku master
   ```
4. Note the provisioned URL (e.g. `https://my-financial-api.herokuapp.com`).

### Phase B: Hooking up the Frontend (Vercel / Netlify)
The React/Vite instance must be converted into physical static HTML/JS/CSS assets.
1. Target the React data fetch routines inside `frontend/src/App.jsx`. Change `http://localhost:8000/api/...` to the new production URI generated in Phase A.
2. Ensure you are inside the `frontend` folder, then build the application:
   ```bash
   npm run build
   ```
3. Use the Vercel CLI (or connect your git repository to their web interface):
   ```bash
   npx vercel --prod
   ```
   *Vercel will ask for the output directory. Guarantee that you input `dist`.*

### Phase C: Finalizing Security (CORS)
Now that your API lives on an open domain, you must prevent foreign websites from querying your endpoints.
1. Go into `backend/config/packages/nelmio_cors.yaml` inside your local Symfony files.
2. Discover the configuration block regulating exact scopes:
   ```yaml
   paths:
       '^/api/':
           allow_origin: ['https://your-shiny-new-vercel-app-url.vercel.app']
           allow_headers: ['*']
           allow_methods: ['POST', 'PUT', 'GET', 'DELETE', 'OPTIONS']
   ```
3. Commit these changes and re-push your PHP code to Heroku. The pipeline will now exclusively accept trade commands originating from your live user dashboard.
