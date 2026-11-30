import { supabase } from './utils/supabase';

async function testConnection() {
  console.log('🔌 Проверяем подключение к Supabase...');
  
  // Проверяем регионы
  const { data: regions, error } = await supabase
    .from('regions')
    .select('*');
  
  if (error) {
    console.error('❌ Ошибка:', error.message);
  } else {
    console.log('✅ Подключение работает!');
    console.log('📊 Регионы:', regions);
  }
}

testConnection();