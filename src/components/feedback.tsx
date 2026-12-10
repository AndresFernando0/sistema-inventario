"use client";

import { CircleAlert, CircleCheck, Info } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const icons = { success: CircleCheck, error: CircleAlert, info: Info };
type Tone = keyof typeof icons;
type Toast = { id: number; tone: Tone; text: string };
type ActionResult = { error?: string; success?: boolean; message?: string };
type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const FeedbackContext = createContext<(tone: Tone, text: string) => void>(
  () => undefined,
);

export function useActionFeedback(state: ActionResult, success?: string) {
  const notify = useContext(FeedbackContext);
  const previous = useRef(state);

  useEffect(() => {
    if (previous.current === state) return;
    previous.current = state;
    const message = state.message ?? (state.success ? success : undefined);
    if (state.error) notify("error", state.error);
    else if (message) notify(state.success ? "success" : "info", message);
  }, [notify, state, success]);
}

function validationMessage(field: Field) {
  const { validity } = field;
  if (validity.valueMissing) return "Completa este campo.";
  if (validity.typeMismatch && field.type === "email")
    return "Escribe un correo valido, como nombre@ejemplo.com.";
  if (validity.typeMismatch && field.type === "url")
    return "Escribe una direccion web valida.";
  if (validity.tooShort && !(field instanceof HTMLSelectElement))
    return `Escribe al menos ${field.minLength} caracteres.`;
  if (validity.rangeUnderflow && field instanceof HTMLInputElement)
    return `El valor minimo es ${field.min}.`;
  if (validity.rangeOverflow && field instanceof HTMLInputElement)
    return `El valor maximo es ${field.max}.`;
  return "Revisa el formato o el valor de este campo.";
}

function useFieldFeedback() {
  useEffect(() => {
    const errors = new WeakMap<
      Field,
      { hint: HTMLElement; clear: () => void }
    >();
    let first: Field | undefined;
    let nextId = 0;

    function invalid(event: Event) {
      const field = event.target;
      if (
        !(field instanceof HTMLInputElement) &&
        !(field instanceof HTMLSelectElement) &&
        !(field instanceof HTMLTextAreaElement)
      )
        return;
      if (!field.form) return;
      event.preventDefault();

      let error = errors.get(field);
      if (!error) {
        const hint = document.createElement("span");
        hint.id = `motorflow-field-error-${++nextId}`;
        hint.className = "feedback-field-hint";
        hint.setAttribute("aria-hidden", "true");
        const describedBy = field.getAttribute("aria-describedby");
        const ariaInvalid = field.getAttribute("aria-invalid");
        field.setAttribute(
          "aria-describedby",
          [describedBy, hint.id].filter(Boolean).join(" "),
        );
        field.setAttribute("aria-invalid", "true");
        field.after(hint);
        const clear = () => {
          if (ariaInvalid === null) field.removeAttribute("aria-invalid");
          else field.setAttribute("aria-invalid", ariaInvalid);
          if (describedBy === null) field.removeAttribute("aria-describedby");
          else field.setAttribute("aria-describedby", describedBy);
          hint.remove();
          errors.delete(field);
        };
        error = { hint, clear };
        errors.set(field, error);
      }
      error.hint.textContent = validationMessage(field);

      if (!first) {
        first = field;
        window.setTimeout(() => {
          first?.focus();
          first = undefined;
        }, 0);
      }
    }

    function update(event: Event) {
      const field = event.target as Field;
      const error = errors.get(field);
      if (!error) return;
      if (field.validity.valid) error.clear();
      else error.hint.textContent = validationMessage(field);
    }

    function reset(event: Event) {
      if (!(event.target instanceof HTMLFormElement)) return;
      for (const field of event.target.elements)
        errors.get(field as Field)?.clear();
    }

    document.addEventListener("invalid", invalid, true);
    document.addEventListener("input", update);
    document.addEventListener("change", update);
    document.addEventListener("reset", reset);
    return () => {
      document.removeEventListener("invalid", invalid, true);
      document.removeEventListener("input", update);
      document.removeEventListener("change", update);
      document.removeEventListener("reset", reset);
    };
  }, []);
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, number>());

  const notify = useCallback((tone: Tone, text: string) => {
    const id = ++nextId.current;
    setToasts((current) => [...current.slice(-2), { id, tone, text }]);
    const timer = window.setTimeout(
      () => {
        timers.current.delete(id);
        setToasts((current) => current.filter((toast) => toast.id !== id));
      },
      tone === "error" ? 8000 : 5000,
    );
    timers.current.set(id, timer);
  }, []);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      activeTimers.forEach((timer) => window.clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);
  useFieldFeedback();

  return (
    <FeedbackContext.Provider value={notify}>
      {children}
      <div className="feedback-stack" role="status" aria-atomic="false">
        {toasts.map(({ id, tone, text }) => {
          const Icon = icons[tone];
          return (
            <div className="feedback-toast" data-tone={tone} key={id}>
              <span className="feedback-icon">
                <Icon size={19} aria-hidden />
              </span>
              <span>{text}</span>
            </div>
          );
        })}
      </div>
    </FeedbackContext.Provider>
  );
}
