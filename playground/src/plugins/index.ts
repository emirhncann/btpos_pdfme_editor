import {
  btposPlugins,
  checkbox,
  date,
  list,
  radioGroup,
  select,
  signature,
  time,
} from '@pdfme/schemas';

/** BTPOS listesi + playground deneme alanının eski şema türleri. */
export const getPlugins = () => ({
  ...btposPlugins,
  List: list,
  Signature: signature,
  Date: date,
  Time: time,
  Select: select,
  Checkbox: checkbox,
  RadioGroup: radioGroup,
});
