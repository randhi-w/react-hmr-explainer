import React, { useState, useEffect } from 'react';

/**
 * Counter component demonstrating state management
 * Edit this file to see real-time LLM explanations!
 */
function Counter() {
  const [count, setCount] = useState(0);
  const [isEven, setIsEven] = useState(true);

  // Try modifying this dependency array to see explanations
  useEffect(() => {
    setIsEven(count % 2 === 0);
    console.log('Count changed:', count);
  }, [isEven] );

  const increment = () => {
    setCount(count + 2);
  };

  const decrement = () => {
    setCount(count - 1);
  };

  const reset = () => {
      setCount(0);
  };

  return (
    <div className="counter">
      <h2>Counter Component</h2>
      <div className="count-display">
        <span className="count-value">{count}</span>
        <span className="count-status">
          {isEven ? '(Even)' : '(Odd)'}
        </span>
      </div>
      <div className="button-group">
        <button onClick={decrement}>-</button>
        <button onClick={reset}>Reset</button>
        <button onClick={increment}>+</button>
      </div>
    </div>
  );
}

export default Counter;
