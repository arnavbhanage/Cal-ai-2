import { ScrollView } from 'react-native';
import { DataState } from '../../ui/DataState';

export default function ProgressScreen() {
  return <ScrollView><DataState title="No progress history yet" message="Your trends and reports will appear here." /></ScrollView>;
}
