import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import '../css/app.css';
import { SimulationStoreProvider } from '@/Store/simulationStore';
import { AppLayout } from '@/Components/Layout/AppLayout';
import { Simulation } from '@/Pages/Simulation';

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <SimulationStoreProvider>
        <AppLayout>
          <Routes>
            <Route path="/" element={<Simulation />} />
            <Route
              path="/comparison"
              element={<Simulation initialDetailsTab="comparison" openDetailsOnMount />}
            />
            <Route
              path="/experiments"
              element={<Simulation initialDetailsTab="experiments" openDetailsOnMount />}
            />
          </Routes>
        </AppLayout>
      </SimulationStoreProvider>
    </BrowserRouter>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
