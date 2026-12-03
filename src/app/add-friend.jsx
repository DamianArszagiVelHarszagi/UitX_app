import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { Avatar, Button } from "@/components/ui";

export default function AddFriendScreen() {
	const [search, setSearch] = useState("");
	const [users, setUsers] = useState([]);
	const [sent, setSent] = useState({});

	useEffect(() => {
		api(`/users?search=${encodeURIComponent(search)}`).then((result) => setUsers(result.data));
	}, [search]);

	async function add(user) {
		await api(`/friends/${user.id}`, { method: "POST" });
		setSent({ ...sent, [user.id]: true });
	}

	return (
		<SafeAreaView style={styles.container}>
			<ScrollView>
			<View style={styles.top}>
				<Pressable style={styles.round} onPress={() => router.back()}>
					<Ionicons name="chevron-back" size={24} color="#FFFFFF" />
				</Pressable>
			</View>
			<View style={styles.search}>
				<Ionicons name="search" size={18} color="#1EFF00" />
				<TextInput
					style={styles.searchInput}
					placeholder="Zoek mensen"
					placeholderTextColor="#8E8E93"
					value={search}
					onChangeText={setSearch}
					autoCapitalize="none"
				/>
			</View>

			<View style={{ height: 40 }} />
				{users.map((user) => (
					<View key={user.id} style={styles.row}>
						<Avatar uri={user.avatar_url} size={50} />
						<Text style={styles.name}>{user.name}</Text>
						<Button
							label={sent[user.id] ? "Verstuurd" : "Toevoegen"}
							onPress={() => (sent[user.id] ? null : add(user))}
						/>
					</View>
				))}
				{users.length === 0 && <Text style={styles.empty}>Niemand gevonden.</Text>}
			</ScrollView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		paddingHorizontal: 16,
	},
	top: {
		flexDirection: "row",
		marginTop: 16,
		paddingHorizontal: 4,
	},
	round: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: "#1EFF00",
		alignItems: "center",
		justifyContent: "center",
	},
	search: {
		flexDirection: "row",
		alignItems: "center",
		height: 42,
		marginTop: 20,
		paddingHorizontal: 14,
		borderRadius: 30,
		borderWidth: 1,
		borderColor: "#1EFF00",
		backgroundColor: "#FFFFFF",
	},
	searchInput: {
		flex: 1,
		marginLeft: 8,
		fontSize: 16,
		fontFamily: "Poppins-Regular",
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		paddingVertical: 10,
		borderBottomWidth: 1,
		borderBottomColor: "#FFFFFF",
	},
	name: {
		flex: 1,
		marginLeft: 12,
		color: "#FFFFFF",
		fontFamily: "Reservation-Wide",
		fontSize: 20,
	},
	empty: {
		color: "#FFFFFF",
		fontSize: 16,
		fontFamily: "Poppins-Regular",
		textAlign: "center",
		marginTop: 20,
	},
});
