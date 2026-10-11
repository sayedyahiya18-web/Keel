import { useState } from 'react';
import { DataProvider } from './DataContext';

import TopBar from './components/TopBar';
import HeroSection from './components/HeroSection';
import MetricsRow from './components/MetricsRow';
import PipelineCard from './components/PipelineCard';
import DeploymentsTable from './components/DeploymentsTable';
import DoraSection from './components/DoraSection';
import BottomRow from './components/BottomRow';
import CopilotPanel from './components/CopilotPanel';
import UploadModal from './components/UploadModal';

function Dashboard() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [showUpload, setShowUpload] = useState(false);

  return (
    <div className="app-shell">

      <div className="main-area">
        <TopBar onUpload={() => setShowUpload(true)} />

        <div className="content-wrapper">
          <div className="main-content">
            <HeroSection activeTab={activeTab} onTabChange={setActiveTab} />

            <div className="dashboard-body">
              {activeTab === 'Overview' && (
                <>
                  <MetricsRow />
                  <div className="middle-row">
                    <PipelineCard />
                    <DoraSection />
                  </div>
                  <DeploymentsTable />
                  <BottomRow />
                </>
              )}

              {activeTab === 'Deployments' && (
                <>
                  <PipelineCard />
                  <DeploymentsTable />
                </>
              )}

              {activeTab === 'DORA Metrics' && (
                <>
                  <MetricsRow />
                  <DoraSection />
                </>
              )}

              {activeTab === 'Pipeline Health' && (
                <>
                  <PipelineCard />
                </>
              )}

              {activeTab === 'Environment Status' && (
                <>
                  <BottomRow />
                </>
              )}
            </div>




          </div>

          <CopilotPanel />
        </div>
      </div>

      {showUpload && <UploadModal onClose={() => setShowUpload(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <DataProvider>
      <Dashboard />
    </DataProvider>
  );
}

