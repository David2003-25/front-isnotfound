import { SingleSelect, type SingleSelectProps } from '../ui/SingleSelect';

export function UnderlineSelect(props: SingleSelectProps & { label: string }) {
  return <SingleSelect {...props} variant="underline"/>;
}
