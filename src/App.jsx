import { BrowserRouter, Routes, Route } from 'react-router-dom'
import WelcomePage from './pages/WelcomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import GetStartedPage from './pages/GetStartedPage'
import RestaurantListPage from './pages/RestaurantListPage'
import CreateRestaurantPage from './pages/CreateRestaurantPage'
import RestaurantDetailPage from './pages/RestaurantDetailPage'
import TablesPage from './pages/TablesPage'
import MenuPage from './pages/MenuPage'
import OrdersPage from './pages/OrdersPage'
import StatsPage from './pages/StatsPage'
import StaffPage from './pages/StaffPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/get-started" element={<GetStartedPage />} />
        <Route path="/restaurants" element={<RestaurantListPage />} />
        <Route path="/restaurants/create" element={<CreateRestaurantPage />} />
        <Route path="/restaurants/:restaurantId/dashboard" element={<RestaurantDetailPage />} />
        <Route path="/restaurants/:restaurantId/tables" element={<TablesPage />} />
        <Route path="/restaurants/:restaurantId/menu" element={<MenuPage />} />
        <Route path="/restaurants/:restaurantId/orders" element={<OrdersPage />} />
        <Route path="/restaurants/:restaurantId/stats" element={<StatsPage />} />
        <Route path="/restaurants/:restaurantId/staff" element={<StaffPage />} />
      </Routes>
    </BrowserRouter>
  )
}
