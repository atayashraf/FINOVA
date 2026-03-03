import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { COLORS, SIZES } from '../constants';

/**
 * Loading skeleton placeholder for cards
 */
const SkeletonCard: React.FC<{ width?: number | string; height?: number }> = ({
  width = '100%',
  height = 80,
}) => {
  const animatedValue = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [animatedValue]);

  const opacity = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { width: width as any, height, opacity },
      ]}
    />
  );
};

/**
 * Dashboard skeleton loader
 */
export const DashboardSkeleton: React.FC = () => (
  <View style={styles.container}>
    <SkeletonCard width="100%" height={160} />
    <View style={styles.row}>
      <SkeletonCard width="48%" height={80} />
      <SkeletonCard width="48%" height={80} />
    </View>
    <SkeletonCard width="100%" height={200} />
    {[1, 2, 3].map((i) => (
      <SkeletonCard key={i} width="100%" height={70} />
    ))}
  </View>
);

/**
 * Transaction list skeleton loader
 */
export const TransactionSkeleton: React.FC = () => (
  <View style={styles.container}>
    {[1, 2, 3, 4, 5, 6].map((i) => (
      <SkeletonCard key={i} width="100%" height={70} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  container: {
    padding: SIZES.padding,
    gap: 12,
  },
  skeleton: {
    backgroundColor: COLORS.border,
    borderRadius: SIZES.radius,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

export default SkeletonCard;
