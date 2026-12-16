import { Component } from 'react';

// Catches unexpected rendering errors so the whole app does not go blank.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Page error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="card error-card" role="alert">
          <h2>Something went wrong on this page.</h2>
          <p className="muted">{String(this.state.error.message || this.state.error)}</p>
          <button type="button" className="btn" onClick={() => this.setState({ error: null })}>Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}
