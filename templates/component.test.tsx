import React from 'react';
import { render } from '@testing-library/react';

import ComponentName from '.';

describe('<ComponentName />', () => {
  it('heeft "component" class op root element', () => {
    const { container } = render(<ComponentName />);
    expect(container.firstChild).toHaveClass('component');
  });

  it('geeft layoutClassName door aan root element', () => {
    const { container } = render(<ComponentName layoutClassName="myLayout" />);
    expect(container.firstChild).toHaveClass('component');
    expect(container.firstChild).toHaveClass('myLayout');
  });

  // Voeg toe als het component varianten heeft:
  // it('voegt variant class toe', () => {
  //   const { container } = render(<ComponentName variant="primary" />);
  //   expect(container.firstChild).toHaveClass('base');
  //   expect(container.firstChild).toHaveClass('componentPrimary');
  // });

  it('snapshot', () => {
    const { container } = render(<ComponentName />);
    expect(container).toMatchSnapshot();
  });
});
