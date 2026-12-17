import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
	clamp,
	Easing,
	Extrapolation,
	interpolate,
	ReduceMotion,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withSequence,
	withSpring,
	withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const green = "#1EFF00";
const purple = "#340C7F";
const grey = "#40404A";
const white = "#FFFFFF";

function random(min, max) {
	return min + Math.random() * (max - min);
}

const shapes = {
	strip: { width: 7, height: 14, borderRadius: 2 },
	dot: { width: 10, height: 10, borderRadius: 5 },
	square: { width: 10, height: 10, borderRadius: 2 },
};

const confetti = Array.from({ length: 14 }, (_, i) => {
	const angle = ((-160 + (140 * i) / 13 + random(-8, 8)) * Math.PI) / 180;
	const distance = random(50, 110);
	const color = [green, white, green, purple][i % 4];
	return {
		look: {
			...shapes[["strip", "dot", "square"][i % 3]],
			backgroundColor: color,
			borderWidth: 1.5,
			borderColor: color === purple ? white : color,
		},
		startX: Math.cos(angle) * 50,
		startY: 0,
		x: Math.cos(angle) * distance,
		y: Math.sin(angle) * distance * 1.4,
		fall: 50,
		spin: random(-360, 360),
		delay: random(0, 0.1),
		fadeFrom: 0.6,
	};
});

const sparkles = Array.from({ length: 8 }, (_, i) => {
	const angle = ((-160 + (140 * i) / 7) * Math.PI) / 180;
	return {
		icon: ["sparkles", "star", "triangle-outline", "ellipse-outline"][i % 4],
		color: [green, white][i % 2],
		size: random(14, 20),
		startX: Math.cos(angle) * 120,
		startY: Math.sin(angle) * 90 - 30,
		x: random(-15, 15),
		y: -25,
		fall: 0,
		spin: random(-60, 60),
		delay: random(0.15, 0.4),
		fadeFrom: 0.35,
	};
});

const pieces = [...confetti, ...sparkles];

function Piece({ piece, burst }) {
	const style = useAnimatedStyle(() => {
		const t = clamp((burst.get() - piece.delay) / (1 - piece.delay), 0, 1);
		const out = 1 - Math.pow(1 - t, 3);
		return {
			opacity: interpolate(t, [0, 0.05, piece.fadeFrom, 1], [0, 1, 1, 0]),
			transform: [
				{ translateX: piece.startX + piece.x * out },
				{ translateY: piece.startY + piece.y * out + piece.fall * t * t },
				{ rotate: `${piece.spin * t}deg` },
				{ scale: interpolate(t, [0, 0.2, 1], [0.2, 1.15, 0.7]) },
			],
		};
	});

	return (
		<Animated.View style={[styles.piece, piece.look, style]}>
			{piece.icon ? <Ionicons name={piece.icon} size={piece.size} color={piece.color} /> : null}
		</Animated.View>
	);
}

export default function JoinButton({ going, onPress, disabled, style }) {
	const reduceMotion = useReducedMotion();
	const [waiting, setWaiting] = useState(false);
	const [playing, setPlaying] = useState(false);
	const scale = useSharedValue(1);
	const check = useSharedValue(0);
	const cover = useSharedValue(0);
	const burst = useSharedValue(0);
	const bubble = useSharedValue(0);

	const party = playing && going;

	const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
	const coverStyle = useAnimatedStyle(() => ({ opacity: cover.get() }));
	const labelStyle = useAnimatedStyle(() => ({
		opacity: interpolate(check.get(), [0, 0.4], [1, 0], Extrapolation.CLAMP),
		transform: [{ scale: interpolate(check.get(), [0, 0.4], [1, 0.6], Extrapolation.CLAMP) }],
	}));
	const checkStyle = useAnimatedStyle(() => ({
		opacity: interpolate(check.get(), [0.1, 0.4], [0, 1], Extrapolation.CLAMP),
		transform: [{ rotate: `${(1 - check.get()) * -90}deg` }, { scale: 0.3 + check.get() * 0.7 }],
	}));
	const bubbleStyle = useAnimatedStyle(() => {
		const shown = bubble.get();
		return {
			opacity: clamp(shown, 0, 1),
			transform: [
				{ translateY: reduceMotion ? 0 : (1 - shown) * 16 },
				{ scale: reduceMotion ? 1 : 0.6 + shown * 0.4 },
			],
		};
	});

	async function press() {
		scale.set(withSequence(withTiming(0.9, { duration: 100 }), withSpring(1, { duration: 400, dampingRatio: 0.4 })));

		if (!going) {
			setPlaying(true);
			check.set(0);
			check.set(withDelay(80, withSpring(1, { duration: 500, dampingRatio: 0.5 })));
			cover.set(1);
			cover.set(withDelay(1250, withTiming(0, { duration: 350 })));
			burst.set(0);
			burst.set(withTiming(1, { duration: 1700, easing: Easing.linear }));
			const pop = reduceMotion ? withTiming(1, { duration: 200 }) : withSpring(1, { duration: 450, dampingRatio: 0.5 });
			bubble.set(0);
			bubble.set(
				withSequence(
					ReduceMotion.Never,
					withDelay(300, pop),
					withDelay(
						800,
						withTiming(0, { duration: 300 }, (finished) => {
							"worklet";
							if (finished) {
								scheduleOnRN(setPlaying, false);
							}
						}),
					),
				),
			);
		}

		setWaiting(true);
		await onPress();
		setWaiting(false);
	}

	return (
		<View style={style}>
			{party && !reduceMotion ? (
				<View style={styles.burst} pointerEvents="none">
					{pieces.map((piece, index) => (
						<Piece key={index} piece={piece} burst={burst} />
					))}
				</View>
			) : null}

			<AnimatedPressable
				onPress={press}
				disabled={disabled || waiting || party}
				accessibilityRole="button"
				accessibilityState={{ selected: going }}
				style={[styles.button, going ? styles.joined : styles.join, scaleStyle]}
			>
				{going ? (
					<>
						<Text style={styles.label}>In mijn planning</Text>
						<Image source={require("@/assets/icons/check_grey.svg")} style={styles.checkIcon} contentFit="contain" />
					</>
				) : (
					<Text style={[styles.label, styles.greenLabel]}>Ik wil gaan</Text>
				)}

				{party && !reduceMotion ? (
					<Animated.View style={[styles.cover, coverStyle]}>
						<Animated.Text style={[styles.label, labelStyle]}>Ik wil gaan</Animated.Text>
						<Animated.View style={[styles.check, checkStyle]}>
							<Image source={require("@/assets/icons/check_grey.svg")} style={styles.bigCheck} contentFit="contain" />
						</Animated.View>
					</Animated.View>
				) : null}
			</AnimatedPressable>

			{party ? (
				<View style={styles.bubbleRow} pointerEvents="none">
					<Animated.View style={[styles.bubble, bubbleStyle]}>
						<Text style={styles.bubbleText}>Je bent erbij!</Text>
					</Animated.View>
				</View>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	button: {
		height: 42,
		borderRadius: 15,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: 8,
	},
	join: {
		backgroundColor: grey,
		borderWidth: 1,
		borderColor: green,
	},
	joined: {
		backgroundColor: green,
	},
	label: {
		fontFamily: "Reservation-Wide",
		fontSize: 18,
		color: grey,
	},
	greenLabel: {
		color: green,
	},
	checkIcon: {
		width: 14,
		height: 10,
	},
	cover: {
		...StyleSheet.absoluteFill,
		borderRadius: 15,
		backgroundColor: green,
		alignItems: "center",
		justifyContent: "center",
	},
	check: {
		position: "absolute",
	},
	bigCheck: {
		width: 28,
		height: 20,
	},
	burst: {
		...StyleSheet.absoluteFill,
		alignItems: "center",
		justifyContent: "center",
	},
	piece: {
		position: "absolute",
	},
	bubbleRow: {
		position: "absolute",
		left: 0,
		right: 0,
		bottom: "100%",
		marginBottom: 16,
		alignItems: "center",
	},
	bubble: {
		backgroundColor: purple,
		borderWidth: 1,
		borderColor: green,
		borderRadius: 15,
		paddingHorizontal: 16,
		paddingVertical: 8,
	},
	bubbleText: {
		fontFamily: "Reservation-Wide",
		fontSize: 16,
		color: white,
	},
});
