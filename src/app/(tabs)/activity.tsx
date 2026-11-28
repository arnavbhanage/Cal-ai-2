import { ScrollView } from 'react-native';
import { DataState } from '../../ui/DataState';

export default function ActivityScreen() {
  return <ScrollView><DataState title="No step history yet" message="Daily steps will appear here after setup." /></ScrollView>;
}
