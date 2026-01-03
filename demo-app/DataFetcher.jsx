import React, { useState, useEffect } from 'react';

/**
 * DataFetcher component demonstrating async operations
 * Try modifying the fetch logic or error handling
 */
function DataFetcher({ apiUrl = 'https://api.example.com/data' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Try changing the dependency array here
  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Simulated data
        const response = {
          items: [
            { id: 1, name: 'Item 1', value: Math.random() },
            { id: 2, name: 'Item 2', value: Math.random() },
            { id: 3, name: 'Item 3', value: Math.random() }
          ],
          timestamp: new Date().toISOString()
        };

        if (isMounted) {
          setData(response);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    // Cleanup function
    return () => {
      isMounted = false;
    };
  }, [apiUrl]);

  const refetch = () => {
    // Trigger re-fetch by updating a dependency
    setData(null);
  };

  if (loading) {
    return <div className="loading">Loading data...</div>;
  }

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  return (
    <div className="data-fetcher">
      <h2>Data Fetcher</h2>
      <button onClick={refetch}>Refresh Data</button>
      
      {data && (
        <div className="data-display">
          <p>Last updated: {new Date(data.timestamp).toLocaleString()}</p>
          <ul>
            {data.items.map(item => (
              <li key={item.id}>
                {item.name}: {item.value.toFixed(3)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default DataFetcher;
