import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import {
    ANIMATION,
    CAR_ROTATION_OFFSET,
    COLORS,
    type SceneSpec,
    type Segment,
} from '@/constants/auth-dimensions';

const carImage = require('@/assets/images/login_register/car_icon.png');
const familyImage = require('@/assets/images/login_register/login_bottom_family.png');
const scanImage = require('@/assets/images/login_register/login_top_scan.png');
const logoImage = require('@/assets/images/logos/logo.png');

const FONT = Platform.select({ web: 'var(--font-display)', default: undefined });

const toPath = (segments: Segment[]) =>
  segments
    .map(
      ([a, b, c, d], i) =>
        `${i === 0 ? `M ${a.x} ${a.y} ` : ''}C ${b.x} ${b.y}, ${c.x} ${c.y}, ${d.x} ${d.y}`,
    )
    .join(' ');

/** Turns the road curve into points the car can follow at a steady speed. */
function sampleRoad(segments: Segment[]) {
  const points: { x: number; y: number; angle: number }[] = [];
  segments.forEach(([a, b, c, d], index) => {
    for (let i = index === 0 ? 0 : 1; i <= ANIMATION.samplesPerSegment; i++) {
      const t = i / ANIMATION.samplesPerSegment;
      const u = 1 - t;
      const at = (k: 'x' | 'y') =>
        u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
      const slope = (k: 'x' | 'y') =>
        3 * u * u * (b[k] - a[k]) + 6 * u * t * (c[k] - b[k]) + 3 * t * t * (d[k] - c[k]);
      points.push({
        x: at('x'),
        y: at('y'),
        angle: (Math.atan2(slope('y'), slope('x')) * 180) / Math.PI,
      });
    }
  });

  let length = 0;
  const distances = points.map((point, i) => {
    if (i > 0) length += Math.hypot(point.x - points[i - 1].x, point.y - points[i - 1].y);
    return length;
  });

  return { points, input: distances.map((distance) => distance / length) };
}

/** Creates individual center-line dashes so each one can appear as the car reaches it. */
function createRoadDashes(points: { x: number; y: number }[], dashLength = 8, gap = 10) {
  const dashes: { d: string; progress: number }[] = [];
  let distance = 0;
  let nextDash = 0;

  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const to = points[i];
    const segmentLength = Math.hypot(to.x - from.x, to.y - from.y);
    const segmentEnd = distance + segmentLength;

    while (nextDash + dashLength <= segmentEnd) {
      const startRatio = (nextDash - distance) / segmentLength;
      const endRatio = (nextDash + dashLength - distance) / segmentLength;
      const start = {
        x: from.x + (to.x - from.x) * startRatio,
        y: from.y + (to.y - from.y) * startRatio,
      };
      const end = {
        x: from.x + (to.x - from.x) * endRatio,
        y: from.y + (to.y - from.y) * endRatio,
      };
      dashes.push({ d: `M ${start.x} ${start.y} L ${end.x} ${end.y}`, progress: nextDash });
      nextDash += dashLength + gap;
    }

    distance = segmentEnd;
  }

  const totalLength = distance;
  return dashes.map((dash) => ({ ...dash, progress: dash.progress / totalLength }));
}

type Props = {
  spec: SceneSpec;
  scale: number;
  /** 0 = start of the road, 1 = at the active step badge */
  progress: number;
  /** 1 = Identify, 2 = Verify OTP */
  step?: 1 | 2;
  /** Desktop result state for drawing the final road + tick/error badge */
  resultStatus?: 'idle' | 'success' | 'failed';
  /** Opacity for scene text (fades out on mobile when bottom sheet scrolls up). */
  textOpacity?: Animated.AnimatedInterpolation<number> | number;
  isMobile: boolean;
  stepText: string;
  /** Screen space to the right of the scene that the road may run into. */
  bleed: number;
};

export function RoadScene({
  spec,
  scale: s,
  progress,
  step = 1,
  resultStatus = 'idle',
  textOpacity = 1,
  isMobile,
  stepText,
  bleed,
}: Props) {
  const stepOneRoad = useMemo(() => sampleRoad(spec.drivePath), [spec]);
  const fullRoad = useMemo(
    () => sampleRoad([...spec.drivePath, ...spec.verifyPath]),
    [spec],
  );
  const resultRoad = useMemo(
    () => (spec.resultPath.length ? sampleRoad(spec.resultPath) : null),
    [spec],
  );
  const stepOneEnd = stepOneRoad.points[stepOneRoad.points.length - 1];
  const stepTwoPos = isMobile
    ? fullRoad.points[fullRoad.points.length - 1]
    : { x: 788, y: 286 };
  const resultEnd = resultRoad ? resultRoad.points[resultRoad.points.length - 1] : null;
  const showResultRoad = !isMobile && resultStatus !== 'idle' && resultRoad !== null;

  const stepOneRatio = useMemo(() => {
    const idx = stepOneRoad.points.length - 1;
    return fullRoad.input[idx] ?? 1;
  }, [fullRoad.input, stepOneRoad.points.length]);

  const targetProgress = step === 2 ? (isMobile ? 1 : stepOneRatio) : progress * stepOneRatio;

  const [drive] = useState(() => new Animated.Value(targetProgress));
  const [resultDrive] = useState(() => new Animated.Value(0));
  const [reversing, setReversing] = useState(false);

  useEffect(() => {
    let previousValue = targetProgress;
    const listener = drive.addListener(({ value }) => {
      setReversing(value < previousValue);
      previousValue = value;
    });
    return () => drive.removeListener(listener);
  }, [drive, targetProgress]);

  useEffect(() => {
    const animation = Animated.timing(drive, {
      toValue: targetProgress,
      duration: ANIMATION.carDurationMs,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [drive, targetProgress]);

  useEffect(() => {
    if (!showResultRoad) {
      resultDrive.setValue(0);
      return;
    }
    resultDrive.setValue(0);
    const animation = Animated.timing(resultDrive, {
      toValue: 1,
      duration: ANIMATION.carDurationMs,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [resultDrive, showResultRoad, resultStatus]);

  const road = fullRoad;
  const roadDashes = useMemo(
    () => createRoadDashes(road.points),
    [road.points],
  );
  const resultDashes = useMemo(
    () => (resultRoad ? createRoadDashes(resultRoad.points) : []),
    [resultRoad],
  );
  const activeRoad = showResultRoad && resultRoad ? resultRoad : road;
  const activeAnim = showResultRoad ? resultDrive : drive;
  const carProgress = activeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, ANIMATION.stopAt],
  });

  const carStyle = {
    width: spec.car.width * s,
    height: spec.car.height * s,
    left: (-spec.car.width * s) / 2,
    top: (-spec.car.height * s) / 2,
    transform: [
      {
        translateX: carProgress.interpolate({
          inputRange: activeRoad.input,
          outputRange: activeRoad.points.map((point) => point.x * s),
        }),
      },
      {
        translateY: carProgress.interpolate({
          inputRange: activeRoad.input,
          outputRange: activeRoad.points.map((point) => point.y * s),
        }),
      },
      {
        rotate: carProgress.interpolate({
          inputRange: activeRoad.input,
          outputRange: activeRoad.points.map(
            (point) => `${point.angle + 180 + CAR_ROTATION_OFFSET}deg`,
          ),
        }),
      },
      { scaleX: !showResultRoad && reversing ? -1 : 1 },
    ],
  };

  const circle = (c: SceneSpec['mainCircle'], source: number, label: string) => (
    <View
      style={[
        styles.circle,
        {
          left: (c.cx - c.ring) * s,
          top: (c.cy - c.ring) * s,
          width: c.ring * 2 * s,
          height: c.ring * 2 * s,
          borderRadius: c.ring * s,
        },
      ]}>
      <View
        style={{
          width: c.photo * 2 * s,
          height: c.photo * 2 * s,
          borderRadius: c.photo * s,
          overflow: 'hidden',
        }}>
        <Image
          accessibilityLabel={label}
          source={source}
          resizeMode="cover"
          style={styles.fill}
        />
      </View>
    </View>
  );

  const badge = spec.road.badge;
  const { logo, title, stepLabel, verifyLabel } = spec;

  return (
    <View style={{ width: spec.width * s, height: spec.height * s }}>
      {circle(spec.mainCircle, scanImage, 'Scanning a vehicle safety QR code')}

      <Svg
        width={spec.width * s + bleed}
        height={spec.height * s}
        viewBox={`0 0 ${spec.width + bleed / s} ${spec.height}`}
        style={styles.road}>
        {[spec.drivePath, step === 2 || isMobile ? spec.verifyPath : [], spec.tailPath].map(
          (segments, i) =>
            segments.length ? (
              <Path
                key={`road-${i}`}
                d={toPath(segments)}
                fill="none"
                stroke={isMobile ? COLORS.roadMobile : COLORS.road}
                strokeWidth={spec.road.width}
                strokeLinecap="round"
              />
            ) : null,
        )}
        {roadDashes.map((dash, index) => (
          <Path
            key={`dash-${index}`}
            d={dash.d}
            fill="none"
            stroke={COLORS.white}
            strokeWidth={spec.road.dash}
            strokeLinecap="round"
            opacity={dash.progress <= targetProgress ? 1 : 0}
          />
        ))}
        {showResultRoad ? (
          <>
            <Path
              d={toPath(spec.resultPath)}
              fill="none"
              stroke={resultStatus === 'failed' ? '#D94343' : COLORS.road}
              strokeWidth={spec.road.width}
              strokeLinecap="round"
            />
            {resultDashes.map((dash, index) => (
              <Path
                key={`result-dash-${index}`}
                d={dash.d}
                fill="none"
                stroke={COLORS.white}
                strokeWidth={spec.road.dash}
                strokeLinecap="round"
              />
            ))}
          </>
        ) : null}
      </Svg>

      {circle(spec.familyCircle, familyImage, 'Happy family')}

      <View style={[styles.logoRow, { left: logo.x * s, top: logo.y * s, gap: 4 * s }]}>
        <Image
          accessibilityLabel="Mana Vahanamitra"
          source={logoImage}
          resizeMode="contain"
          style={{ width: logo.size * 4.2 * s, height: logo.size * s }}
        />
      </View>

      <Animated.Text
        accessibilityRole="header"
        style={[
          styles.title,
          {
            left: title.x * s,
            top: title.y * s,
            fontSize: title.size * s,
            lineHeight: title.lineHeight * s,
            opacity: textOpacity,
          },
        ]}>
        {'Safety begins\nwith a connection.'}
      </Animated.Text>

      <View
        style={[
          styles.badge,
          {
            left: (stepOneEnd.x - badge) * s,
            top: (stepOneEnd.y - badge) * s,
            width: badge * 2 * s,
            height: badge * 2 * s,
            borderRadius: badge * s,
          },
        ]}>
        <Text style={[styles.badgeText, { fontSize: badge * 0.85 * s }]}>01</Text>
      </View>

      <Animated.View
        style={{
          position: 'absolute',
          left: stepLabel.x * s,
          top: stepLabel.y * s,
          width: stepLabel.width * s,
          opacity: textOpacity,
        }}>
        <Text style={[styles.stepTitle, { fontSize: stepLabel.titleSize * s }]}>Identify</Text>
        <Text style={[styles.stepText, { fontSize: stepLabel.textSize * s, marginTop: 3 * s }]}>
          {stepText}
        </Text>
      </Animated.View>

      {step === 2 ? (
        <>
          <View
            style={[
              styles.badge,
              {
                left: (stepTwoPos.x - badge) * s,
                top: (stepTwoPos.y - badge) * s,
                width: badge * 2 * s,
                height: badge * 2 * s,
                borderRadius: badge * s,
                backgroundColor: COLORS.road,
              },
            ]}>
            <Text style={[styles.badgeText, { fontSize: badge * 0.85 * s }]}>02</Text>
          </View>

          <Animated.View
            style={{
              position: 'absolute',
              left: verifyLabel.x * s,
              top: verifyLabel.y * s,
              width: verifyLabel.width * s,
              opacity: textOpacity,
            }}>
            <Text style={[styles.stepTitle, { fontSize: verifyLabel.titleSize * s }]}>Verify</Text>
            <Text
              style={[
                styles.stepText,
                { fontSize: verifyLabel.textSize * s, marginTop: 3 * s },
              ]}>
              Enter the 4-digit OTP sent to your phone
            </Text>
          </Animated.View>
        </>
      ) : null}

      {showResultRoad && resultEnd ? (
        <View
          style={[
            styles.resultBadge,
            {
              left: (resultEnd.x - 16) * s,
              top: (resultEnd.y - 16) * s,
              width: 32 * s,
              height: 32 * s,
              borderRadius: 16 * s,
              borderColor: resultStatus === 'failed' ? '#D94343' : COLORS.green,
            },
          ]}>
          <Text
            style={{
              color: resultStatus === 'failed' ? '#D94343' : COLORS.green,
              fontSize: 16 * s,
              fontWeight: '900',
            }}>
            {resultStatus === 'failed' ? '!' : '✓'}
          </Text>
        </View>
      ) : null}

      <Animated.Image
        source={carImage}
        resizeMode="contain"
        style={[styles.car, carStyle]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  road: { position: 'absolute', left: 0, top: 0 },
  circle: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.greenRing,
  },
  logoRow: { position: 'absolute', flexDirection: 'row', alignItems: 'center' },
  logoMark: { color: COLORS.green, fontWeight: '900', fontFamily: FONT },
  logoSmall: { color: COLORS.ink, fontWeight: '800', fontFamily: FONT },
  logoName: { color: COLORS.green, fontWeight: '900', fontFamily: FONT },
  title: { position: 'absolute', color: COLORS.ink, fontWeight: '900', fontFamily: FONT },
  badge: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.road,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  badgeText: { color: COLORS.white, fontWeight: '800', fontFamily: FONT },
  stepTitle: { color: COLORS.ink, fontWeight: '800', fontFamily: FONT },
  stepText: { color: COLORS.muted, fontFamily: FONT },
  resultBadge: {
    position: 'absolute',
    backgroundColor: COLORS.white,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  car: { position: 'absolute' },
});