
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './views/Home';
import DirectStrokeQuery from './components/DirectStrokeQuery/DirectStrokeQuery';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/direct-stroke-query" element={<DirectStrokeQuery />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;