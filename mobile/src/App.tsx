import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Text, View } from 'react-native'

function Home() {
  return <View style={{ padding: 16 }}><Text>Home</Text></View>
}
function Search() {
  return <View style={{ padding: 16 }}><Text>Search</Text></View>
}
function Appointments() {
  return <View style={{ padding: 16 }}><Text>Appointments</Text></View>
}
function Profile() {
  return <View style={{ padding: 16 }}><Text>Profile</Text></View>
}

const Tab = createBottomTabNavigator()

export default function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator>
        <Tab.Screen name="Home" component={Home} />
        <Tab.Screen name="Search" component={Search} />
        <Tab.Screen name="Appointments" component={Appointments} />
        <Tab.Screen name="Profile" component={Profile} />
      </Tab.Navigator>
    </NavigationContainer>
  )
}
