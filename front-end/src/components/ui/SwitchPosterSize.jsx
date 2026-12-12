import { useState } from 'react';
import PropTypes from 'prop-types';
import * as Tabs from '@radix-ui/react-tabs';

import ErrorText from './ErrorText';

const TRIGGER_CLASS = "whitespace-nowrap px-4 py-3 sm:px-6 font-medium transition hover:text-secondary data-[state=active]:-mb-[2px] data-[state=active]:border-b-2 data-[state=active]:border-secondary data-[state=active]:text-secondary";

// `value` opcional: quem passa o tamanho controla a escolha (ela sobrevive a remontagens).
function SwitchPosterSize({ handleSizeChange, value, errors = {} }) {
  const [ownSize, setSelectedSize] = useState("cartaz-grande");
  const selectedSize = value ?? ownSize;

  const handleChange = (size) => {
    setSelectedSize(size);
    handleSizeChange(size);
  };

  return (
    <div className="my-5">
      <h5 className="mb-3 text-center text-lg font-medium text-card-foreground">Qual o tamanho do Cartaz?</h5>
      <div className="flex justify-center w-full px-4">
        <Tabs.Root value={selectedSize} onValueChange={handleChange} className="max-w-sm">
          <Tabs.List className="flex justify-center gap-2 border-b-2 border-border text-muted-foreground">
            <Tabs.Trigger value="cartaz-grande" className={TRIGGER_CLASS}>
              Grande - A4
            </Tabs.Trigger>
            <Tabs.Trigger value="cartaz-pequeno" className={TRIGGER_CLASS}>
              Pequeno - A5
            </Tabs.Trigger>
          </Tabs.List>
        </Tabs.Root>
      </div>
      <ErrorText className="mt-1">{errors.tamanho?.message}</ErrorText>
    </div>
  );
}

SwitchPosterSize.propTypes = {
  handleSizeChange: PropTypes.func.isRequired,
  value: PropTypes.oneOf(["cartaz-grande", "cartaz-pequeno"]),
  errors: PropTypes.object
};

export default SwitchPosterSize;
