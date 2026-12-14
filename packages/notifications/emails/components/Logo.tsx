import { Img } from '@react-email/components';
import React from 'react';

export function Logo() {
  return (
    <Img
      src="https://abtme.nyc/assets/logo.png"
      width="42"
      height="42"
      alt="abtme.nyc"
      style={logo}
    />
  );
}

const logo = {
  borderRadius: 8,
  width: 52,
  height: 52,
  margin: '0 auto',
};
