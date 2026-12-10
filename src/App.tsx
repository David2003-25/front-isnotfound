import {MovimientosView} from './features/movimientos/MovimientosView';
import {LogisticaListView} from './features/movimientos/LogisticaListView';
import {DevolucionForm,NuevaGreView,TrasladoForm} from './features/movimientos/LogisticaNuevoView';
import {movementCreationPaths} from './features/movimientos/rutasMovimientos';
import {StockView, AlmacenesReporteView,KardexView} from './features/reportes/InventarioView';
import { ClientesView } from './features/ventas/ClientesView';
import { DocumentosVentaView, DocumentoVentaNuevo, DocumentoVentaDetalle } from './features/ventas/DocumentosVentaView';
import { ProveedoresView } from './features/compras/ProveedoresView';
import { DocumentosView, DocumentoDetalleView, DocumentoNuevoView } from './features/compras/DocumentosView';
import { createBrowserRouter, RouterProvider, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { MainLayout } from './layouts/MainLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { LoginView } from './features/auth/LoginView';
import { useToast } from './hooks/useToast';
import { ConfiguracionView } from './features/configuracion/ConfiguracionView';
import { ConfiguracionSectionView } from './features/configuracion/ConfiguracionSectionView';
import { UsuariosView } from './features/usuarios/UsuariosView';
import { RolesView } from './features/usuarios/RolesView';
import { ReportesView } from './features/reportes/ReportesView';
import { AuditoriaView } from './features/reportes/AuditoriaView';
import { ProductosView } from './features/catalogo/ProductosView';
import { MaestroCatalogoView } from './features/catalogo/MaestroCatalogoView';
import { Button } from './components/ui';

// Vista de ejemplo interactiva para probar componentes UI en los módulos
const DemoPage = ({ title }: { title: string }) => {
  const { success, error, warning, info } = useToast();

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-outline-variant/30 p-6 shadow-xs">
        <h1 className="text-xl font-semibold text-on-surface mb-2">{title}</h1>
        <p className="text-sm text-on-surface-variant mb-6">
          Módulo de {title.toLowerCase()}. Puedes interactuar y probar el sistema de notificaciones y diálogos reutilizables.
        </p>

        <div className="flex flex-wrap gap-3">
          <Button
            size="sm"
            variant="primary"
            onClick={() => success('Acción guardada correctamente en el sistema.', 'Éxito')}
          >
            Toast Éxito
          </Button>

          <Button
            size="sm"
            variant="danger"
            onClick={() => error('No se pudo conectar con el endpoint solicitado.', 'Error')}
          >
            Toast Error
          </Button>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => warning('Quedan pocos registros disponibles en inventario.', 'Advertencia')}
          >
            Toast Advertencia
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => info('Nuevo reporte generado en segundo plano.', 'Información')}
          >
            Toast Información
          </Button>
        </div>
      </div>
    </div>
  );
};

function AppRoutes() {
  return (
          <Routes>
            {/* Ruta pública: Login */}
            <Route
              path="/login"
              element={
                <AuthLayout>
                  <LoginView />
                </AuthLayout>
              }
            />

            {/* Rutas protegidas: Módulos con MainLayout */}
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Routes>
                      <Route path="/" element={<Navigate to="/reportes" replace />} />
                      <Route path="/reportes" element={<ReportesView />} />
                      <Route path="/pedidos/nuevo" element={<ProtectedRoute module="COMPRAS"><DocumentoNuevoView tipo="pedido" /></ProtectedRoute>} />
                      <Route path="/pedidos/:id" element={<ProtectedRoute module="COMPRAS"><DocumentoDetalleView tipo="pedido" /></ProtectedRoute>} />
                      <Route path="/pedidos" element={<ProtectedRoute module="COMPRAS"><DocumentosView key="pedido" tipo="pedido" /></ProtectedRoute>} />
                      <Route path="/compras/nuevo" element={<ProtectedRoute module="COMPRAS"><DocumentoNuevoView tipo="compra" /></ProtectedRoute>} />
                      <Route path="/compras/:id" element={<ProtectedRoute module="COMPRAS"><DocumentoDetalleView tipo="compra" /></ProtectedRoute>} />
                      <Route path="/compras" element={<ProtectedRoute module="COMPRAS"><DocumentosView key="compra" tipo="compra" /></ProtectedRoute>} />
                      <Route path="/proformas/nuevo" element={<ProtectedRoute module="VENTAS"><DocumentoVentaNuevo key="proforma/nuevo" tipo="proforma" /></ProtectedRoute>} />
<Route path="/proformas/:id" element={<ProtectedRoute module="VENTAS"><DocumentoVentaDetalle key="proforma/:id" tipo="proforma" /></ProtectedRoute>} />
<Route path="/proformas" element={<ProtectedRoute module="VENTAS"><DocumentosVentaView key="proforma" tipo="proforma" /></ProtectedRoute>} />
                      <Route path="/ventas/nuevo" element={<ProtectedRoute module="VENTAS"><DocumentoVentaNuevo key="venta/nuevo" tipo="venta" /></ProtectedRoute>} />
<Route path="/ventas/:id" element={<ProtectedRoute module="VENTAS"><DocumentoVentaDetalle key="venta/:id" tipo="venta" /></ProtectedRoute>} />
<Route path="/ventas" element={<ProtectedRoute module="VENTAS"><DocumentosVentaView key="venta" tipo="venta" /></ProtectedRoute>} />
                      <Route path="/movimientos" element={<ProtectedRoute module="ALMACENES"><MovimientosView /></ProtectedRoute>} />
                      <Route path="/movimientos/gre" element={<ProtectedRoute module="ALMACENES"><LogisticaListView key="gre" kind="gre"/></ProtectedRoute>} />
                      <Route path="/movimientos/traslados" element={<ProtectedRoute module="ALMACENES"><LogisticaListView key="traslado" kind="traslado"/></ProtectedRoute>} />
                      <Route path="/movimientos/devoluciones" element={<ProtectedRoute module="ALMACENES"><LogisticaListView key="devolucion" kind="devolucion"/></ProtectedRoute>} />
                      <Route path={movementCreationPaths.gre} element={<NuevaGreView/>} />
                      <Route path={movementCreationPaths.traslado} element={<ProtectedRoute module="ALMACENES"><TrasladoForm/></ProtectedRoute>} />
                      <Route path={movementCreationPaths.devolucion} element={<ProtectedRoute module="ALMACENES"><DevolucionForm/></ProtectedRoute>} />
                      <Route path="/movimientos/ajustes" element={<ProtectedRoute module="ALMACENES"><KardexView key="ajustes" ajustes/></ProtectedRoute>} />
                      <Route path="/reportes/almacenes" element={<ProtectedRoute module="ALMACENES"><AlmacenesReporteView/></ProtectedRoute>} />
                      <Route path="/reportes/stock" element={<ProtectedRoute module="ALMACENES"><StockView/></ProtectedRoute>} />
                      <Route path="/reportes/kardex" element={<ProtectedRoute module="ALMACENES"><KardexView key="kardex"/></ProtectedRoute>} />
                      <Route path="/productos" element={<ProtectedRoute module="PRODUCTOS"><ProductosView /></ProtectedRoute>} />
                      <Route path="/productos/:id" element={<ProtectedRoute module="PRODUCTOS"><ProductosView /></ProtectedRoute>} />
                      <Route path="/configuracion/categorias" element={<ProtectedRoute module="PRODUCTOS"><MaestroCatalogoView key="categoria" /></ProtectedRoute>} />
                      <Route path="/configuracion/unidades" element={<ProtectedRoute module="PRODUCTOS"><MaestroCatalogoView key="unidad" unidad /></ProtectedRoute>} />
                      <Route path="/clientes" element={<ProtectedRoute module="VENTAS"><ClientesView /></ProtectedRoute>} />
                      <Route path="/proveedores" element={<ProtectedRoute module="COMPRAS"><ProveedoresView /></ProtectedRoute>} />
                      <Route path="/usuarios" element={<ProtectedRoute module="USUARIOS"><UsuariosView /></ProtectedRoute>} />
                      <Route path="/configuracion" element={<ProtectedRoute anyModules={["EMPRESA","USUARIOS","PRODUCTOS"]}><ConfiguracionView /></ProtectedRoute>} />
                      <Route path="/configuracion/roles" element={<ProtectedRoute module="USUARIOS"><RolesView /></ProtectedRoute>} />
                      <Route path="/reportes/auditoria" element={<ProtectedRoute module="USUARIOS"><AuditoriaView /></ProtectedRoute>} />
                      <Route path="/configuracion/empresa" element={<ProtectedRoute module="EMPRESA"><ConfiguracionSectionView section="Empresa" /></ProtectedRoute>} />
                      <Route path="/configuracion/sucursales" element={<ProtectedRoute module="EMPRESA"><ConfiguracionSectionView section="Sucursales" /></ProtectedRoute>} />
                      <Route path="/configuracion/almacenes" element={<ProtectedRoute module="EMPRESA"><ConfiguracionSectionView section="Almacenes" /></ProtectedRoute>} />
                      <Route path="/configuracion/series" element={<ProtectedRoute module="EMPRESA"><ConfiguracionSectionView section="Series" /></ProtectedRoute>} />
                      <Route path="*" element={<DemoPage title="Página no encontrada (404)" />} />
                    </Routes>
                  </MainLayout>
                </ProtectedRoute>
              }
            />
          </Routes>
  );
}

// El enrutador de datos permite confirmar la salida de formularios con cambios.
const router = createBrowserRouter([{ path: '/*', element: <AppRoutes/> }]);

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <RouterProvider router={router}/>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
