import { useState } from "react";

/** Small form helper: values, per-field errors, a form-level error and a busy flag. */
export function useForm(initial, validate, submit) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const setValue = (k, v) => {
    setValues((s) => ({ ...s, [k]: v }));
    setErrors((s) => ({ ...s, [k]: "" }));
  };
  const bind = (k) => ({ name: k, value: values[k], error: errors[k], onChange: (e) => setValue(k, e.target.value) });
  const onSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const bad = validate(values);
    setErrors(bad);
    setFailure("");
    const first = Object.keys(bad).find((k) => bad[k]);
    if (first) return form.elements[first]?.focus?.();
    setBusy(true);
    try {
      await submit(values);
    } catch (x) {
      setFailure(x.message);
    } finally {
      setBusy(false);
    }
  };
  return { values, setValue, setValues, errors, failure, busy, bind, onSubmit };
}
