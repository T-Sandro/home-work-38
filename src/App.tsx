import React, { useState } from "react";
import Button from "./components/Button";
import Input from "./components/Input";

const App: React.FC = () => {
  const [value, setValue] = useState<string>("");

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value);
  };

  const handleButtonClick = () => {
    alert(`Введено: ${value}`);
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Мій React + TS проект</h1>

      <Input
        placeholder="Введіть текст..."
        type="text"
        onChange={handleInputChange}
      />

      <div className="mt-4">
        <Button text="Натисни мене" type="button" onClick={handleButtonClick} />
      </div>
    </div>
  );
};

export default App;
