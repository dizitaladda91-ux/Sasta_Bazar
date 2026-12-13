import { useEffect, useState } from 'react';
import { getAvailableColors } from '../data/colorHex.js';
import { api } from '../services/api';

export function useProductColors(params = {}) {
  const key = JSON.stringify(params);
  const [state, setState] = useState({ colors: [], loading: true, error: '' });

  useEffect(() => {
    let active = true;
    const requestParams = JSON.parse(key);
    api.getProductColors(requestParams)
      .then((colors) => active && setState({
        colors: getAvailableColors(colors.map((color) => ({ colors: [color] }))),
        loading: false,
        error: ''
      }))
      .catch((error) => active && setState({ colors: [], loading: false, error: error.message }));
    return () => { active = false; };
  }, [key]);

  return state;
}
