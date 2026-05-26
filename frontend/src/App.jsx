import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Clock, Wallet, ArrowRightLeft } from 'lucide-react';
import './App.css';

function App() {
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Trade Modal State
  const [tradeAsset, setTradeAsset] = useState(null);
  const [tradeAction, setTradeAction] = useState('BUY');
  const [tradeAmount, setTradeAmount] = useState('');
  const [isTrading, setIsTrading] = useState(false);
  const [tradeMessage, setTradeMessage] = useState(null);

  useEffect(() => {
    fetch('http://localhost:8000/api/portfolio')
      .then(res => {
        if (!res.ok) throw new Error("Failed to load data");
        return res.json();
      })
      .then(data => {
        setPortfolio(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  const handleTrade = (e) => {
    e.preventDefault();
    if (!tradeAsset || !tradeAmount || isNaN(tradeAmount) || Number(tradeAmount) <= 0) return;

    setIsTrading(true);
    setTradeMessage(null);

    fetch('http://localhost:8000/api/trade', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symbol: tradeAsset.symbol,
        action: tradeAction,
        amount: Number(tradeAmount)
      })
    })
    .then(res => res.json())
    .then(data => {
      if(data.error) throw new Error(data.error);
      setTradeMessage({ type: 'success', text: data.message });
      
      // Update local state to reflect the transaction instantly
      setPortfolio(prev => {
        const valChange = tradeAction === 'BUY' ? Number(tradeAmount) : -Number(tradeAmount);
        return {
           ...prev,
           buyingPower: prev.buyingPower - valChange,
           assets: prev.assets.map(a => 
              a.symbol === tradeAsset.symbol 
                ? { ...a, value: a.value + valChange } 
                : a
           ),
           recentTransactions: [
             { id: data.receipt.id, date: data.receipt.date, type: tradeAction, symbol: tradeAsset.symbol, amount: Number(tradeAmount), status: 'Completed' },
             ...prev.recentTransactions
           ].slice(0, 10)
        };
      });

      setTradeAmount('');
      setTimeout(() => {
         setTradeMessage(null);
         setTradeAsset(null);
      }, 3000);
    })
    .catch(err => {
      setTradeMessage({ type: 'error', text: err.message });
    })
    .finally(() => setIsTrading(false));
  };

  if (loading) return <div className="container"><h2>Loading investment data...</h2></div>;
  if (error) return (
    <div className="container error">
      <h2>Error: {error}</h2>
      <p>Ensure the Symfony backend is running tightly on port 8000 (<code>symfony server:start</code>).</p>
    </div>
  );

  return (
    <div className="container">
      <header className="header">
        <h1>Financial Portfolio Dashboard</h1>
        <div className="balance-wrapper">
            <div className="balance-card buying-power">
            <p>Buying Power</p>
            <h2>
                {new Intl.NumberFormat('de-DE', { style: 'currency', currency: portfolio.currency }).format(portfolio.buyingPower)}
            </h2>
            </div>
            <div className="balance-card">
            <p>Total Portfolio Balance</p>
            <h2>
                {new Intl.NumberFormat('de-DE', { style: 'currency', currency: portfolio.currency }).format(portfolio.balance)}
            </h2>
            </div>
        </div>
      </header>

      <main>
        <div className="layout-grid">
            <div className="main-col">
                <div className="widget chart-container">
                    <h3>Portfolio Performance</h3>
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                        <LineChart data={portfolio.chartData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                            <XAxis dataKey="month" axisLine={false} tickLine={false} />
                            <YAxis domain={['dataMin - 10000', 'dataMax + 10000']} axisLine={false} tickLine={false} tickFormatter={(tick) => `€${tick/1000}k`} />
                            <Tooltip 
                            formatter={(value) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: portfolio.currency }).format(value)}
                            />
                            <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 8 }} />
                        </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="widget assets-container">
                    <h3>Your Assets</h3>
                    <div className="assets-grid">
                        {portfolio.assets.map(asset => {
                        const isPositive = asset.performance.startsWith('+');
                        return (
                            <div key={asset.symbol} className="asset-card">
                                <div className="asset-header">
                                    <strong>{asset.symbol}</strong>
                                    <span className={`badge ${isPositive ? 'positive' : 'negative'}`}>
                                    {isPositive ? <TrendingUp size={14}/> : <TrendingDown size={14}/>} 
                                    {asset.performance}
                                    </span>
                                </div>
                                <p className="asset-name">{asset.name}</p>
                                <div className="asset-foot">
                                    <p className="asset-value">
                                        {new Intl.NumberFormat('de-DE', { style: 'currency', currency: portfolio.currency }).format(asset.value)}
                                    </p>
                                    <button className="btn-small" onClick={() => setTradeAsset(asset)}>Trade</button>
                                </div>
                            </div>
                        )
                        })}
                    </div>
                </div>
            </div>

            <div className="side-col">
                <div className="widget history-container">
                    <h3><Clock size={18} style={{marginRight: '8px', verticalAlign: 'middle'}}/> Recent Activity</h3>
                    <div className="history-list">
                        {portfolio.recentTransactions.map(tx => (
                            <div key={tx.id} className="history-item">
                                <div className="hx-icon">
                                    {tx.type === 'BUY' && <ArrowRightLeft size={16} color="#3b82f6" />}
                                    {tx.type === 'SELL' && <ArrowRightLeft size={16} color="#ef4444" />}
                                    {tx.type === 'DIVIDEND' && <Wallet size={16} color="#10b981" />}
                                    {tx.type === 'DEPOSIT' && <Wallet size={16} color="#10b981" />}
                                </div>
                                <div className="hx-details">
                                    <p className="hx-title"><strong>{tx.type}</strong> {tx.symbol}</p>
                                    <p className="hx-date">{tx.date}</p>
                                </div>
                                <div className="hx-amount">
                                    {new Intl.NumberFormat('de-DE', { style: 'currency', currency: portfolio.currency }).format(tx.amount)}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
      </main>

      {/* Basic Trade Modal */}
      {tradeAsset && (
          <div className="modal-overlay">
              <div className="modal">
                  <h3>Trade {tradeAsset.symbol}</h3>
                  <p className="modal-desc">Current Value: {new Intl.NumberFormat('de-DE', { style: 'currency', currency: portfolio.currency }).format(tradeAsset.value)}</p>
                  
                  {tradeMessage && (
                      <div className={`alert alert-${tradeMessage.type}`}>{tradeMessage.text}</div>
                  )}

                  <form onSubmit={handleTrade}>
                      <div className="form-group">
                          <label>Action</label>
                          <select value={tradeAction} onChange={(e) => setTradeAction(e.target.value)}>
                              <option value="BUY">Buy</option>
                              <option value="SELL">Sell</option>
                          </select>
                      </div>
                      <div className="form-group">
                          <label>Amount (in {portfolio.currency})</label>
                          <input 
                              type="number" 
                              min="1"
                              step="0.01"
                              value={tradeAmount} 
                              onChange={(e) => setTradeAmount(e.target.value)}
                              placeholder="e.g. 500"
                              disabled={isTrading}
                          />
                      </div>
                      <div className="modal-actions">
                          <button type="button" className="btn-cancel" onClick={() => setTradeAsset(null)} disabled={isTrading}>Cancel</button>
                          <button type="submit" className="btn-submit" disabled={isTrading}>
                             {isTrading ? 'Processing...' : 'Confirm Trade'}
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
}

export default App;
