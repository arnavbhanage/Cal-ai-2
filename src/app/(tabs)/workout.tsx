import { ScrollView } from 'react-native';
import { DataState } from '../../ui/DataState';

export default function WorkoutScreen() {
  return <ScrollView><DataState title="No workouts yet" message="Your routines and sessions will appear here." /></ScrollView>;
}
