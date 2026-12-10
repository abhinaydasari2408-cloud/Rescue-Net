import React, { useCallback, useEffect, useState } from 'react';
import { api } from './services/api';
import type { DashboardOverview, NavPageId, ScenarioId } from './types';
import { DashboardLayout } from './layouts/DashboardLayout';
import { OverviewPage } from './pages/OverviewPage';
import { DisasterMapPage } from './pages/DisasterMapPage';
import { ImageIntelligencePage } from './pages/ImageIntelligencePage';
import { AgentCenterPage } from './pages/AgentCenterPage';
import { SupplyManagementPage } from './pages/SupplyManagementPage';
import { EmergencyRequestsPage } from './pages/EmergencyRequestsPage';
import { RouteOptimizationPage } from './pages/RouteOptimizationPage';
import { DeliveryTrackingPage } from './pages/DeliveryTrackingPage';
import { AlertsPage } from './pages/AlertsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  const [activePage, setActivePage] = useState<NavPageId>('overview');
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [backendHealthy, setBackendHealthy] = useState(true);
  const [globalSearch, setGlobalSearch] = useState('');
  const [scenarioVersion, setScenarioVersion] = useState(0);
  const [highlightWorkflowRunner, setHighlightWorkflowRunner] = useState(false);

  const refreshCore = useCallback(async () => {
    try {
      const [dash, al] = await Promise.all([api.getDashboardOverview(), api.getAlerts()]);
      setOverview(dash);
      setUnreadAlerts(al.unread_count);
      setBackendHealthy(true);
    } catch {
      setBackendHealthy(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCore();
  }, [refreshCore]);

  const handleSwitchScenario = async (scenario: ScenarioId) => {
    await api.switchScenario(scenario);
    setScenarioVersion((v) => v + 1);
    await refreshCore();
  };

  const handleLoadDemo = async () => {
    await api.loadDemoScenario();
    setScenarioVersion((v) => v + 1);
    await refreshCore();
  };

  const handleRunWorkflowFromOverview = () => {
    setHighlightWorkflowRunner(true);
    setActivePage('agents');
  };

  const scenarioKey = `${overview?.scenario.id || 'severe_flooding'}-${scenarioVersion}`;

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return (
          <OverviewPage
            data={overview}
            loading={loading}
            activeScenario={overview?.scenario.id || 'severe_flooding'}
            onSwitchScenario={handleSwitchScenario}
            onLoadDemo={handleLoadDemo}
            onRunWorkflowDirect={handleRunWorkflowFromOverview}
            onNavigate={setActivePage}
          />
        );
      case 'map':
        return <DisasterMapPage scenarioKey={scenarioKey} />;
      case 'image-intelligence':
        return <ImageIntelligencePage onIncidentSaved={refreshCore} />;
      case 'agents':
        return (
          <AgentCenterPage
            onWorkflowApproved={refreshCore}
            autoOpenRunner={highlightWorkflowRunner}
          />
        );
      case 'supply':
        return <SupplyManagementPage onInventoryChanged={refreshCore} />;
      case 'requests':
        return <EmergencyRequestsPage onRequestsChanged={refreshCore} />;
      case 'routes':
        return (
          <RouteOptimizationPage scenarioKey={scenarioKey} onDeliveryCreated={refreshCore} />
        );
      case 'deliveries':
        return (
          <DeliveryTrackingPage scenarioKey={scenarioKey} onDeliveryChanged={refreshCore} />
        );
      case 'alerts':
        return <AlertsPage onAlertsChanged={refreshCore} />;
      case 'reports':
        return <ReportsPage scenarioKey={scenarioKey} />;
      case 'settings':
        return <SettingsPage />;
      default:
        return null;
    }
  };

  return (
    <DashboardLayout
      activePage={activePage}
      onNavigate={(page) => {
        setHighlightWorkflowRunner(false);
        setActivePage(page);
      }}
      scenario={overview?.scenario || null}
      unreadAlerts={unreadAlerts}
      backendHealthy={backendHealthy}
      globalSearch={globalSearch}
      onGlobalSearchChange={(q) => {
        setGlobalSearch(q);
        if (q.trim() && activePage === 'overview') {
          if (q.toLowerCase().includes('map')) setActivePage('map');
        }
      }}
      onLoadDemo={handleLoadDemo}
    >
      {renderPage()}
    </DashboardLayout>
  );
}

export default App;
