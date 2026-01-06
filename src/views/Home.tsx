import React from 'react';
import DirectStrokeQuery from '../components/DirectStrokeQuery/DirectStrokeQuery';
import './Home.css';

const Home: React.FC = () => {
  return (
    <div className="home">
      <header className="home-header">
        <h1>果果学汉字</h1>
        <p>轻松查询汉字，规范学习笔顺</p>
      </header>

      <div className="direct-stroke-query-section">
        <DirectStrokeQuery />
      </div>
    </div>
  );
};

export default Home;