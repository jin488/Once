import { Component } from "react";
import PantallaError from "./PantallaError.jsx";

// Recoge los errores de cualquier parte de la web y muestra la pantalla de error en vez de dejar la página en blanco
export default class ErrorBoundary extends Component {
  state = { error: null, info: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Error de la aplicación:", error);
    this.setState({ info });
  }

  // Vuelve a la pantalla principal y reintenta mostrar la web
  volverAlInicio = () => {
    location.hash = "#/";
    this.setState({ error: null, info: null });
  };

  render() {
    if (this.state.error) return <PantallaError error={this.state.error} info={this.state.info} alVolverAlInicio={this.volverAlInicio} />;
    return this.props.children;
  }
}
