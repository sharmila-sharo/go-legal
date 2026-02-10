import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Text, View } from 'react-native'

function Screen({ title }) {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text>{title}</Text></View>
}

const Tab = createBottomTabNavigator()

export default function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator>
        <Tab.Screen name="Home" children={() => <Screen title="Home" />} />
        <Tab.Screen name="Search" children={() => <Screen title="Search" />} />
        <Tab.Screen name="Appointments" children={() => <Screen title="Appointments" />} />
        <Tab.Screen name="Profile" children={() => <Screen title="Profile" />} />
      </Tab.Navigator>
    </NavigationContainer>
  )
}
