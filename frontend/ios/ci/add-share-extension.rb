# Adds the share extension (ios/App/ShareMenu): "gmygym" in the share sheet, which hands a
# restaurant menu link to the app's "Eating out?" as opengym://menu?url=… (frontend
# lib/menu-link.js). No App Group: nothing passes between them but that address.
#
#   ruby frontend/ios/ci/add-share-extension.rb
#
# Running it again changes nothing. A signed build needs the bundle id com.serviggo.gmygym.share.
require 'xcodeproj'

NAME = 'ShareMenu'
BUNDLE_ID = 'com.serviggo.gmygym.share'

dir = File.expand_path('../App', __dir__)
proj = Xcodeproj::Project.open(File.join(dir, 'App.xcodeproj'))
app = proj.targets.find { |t| t.name == 'App' }
abort 'no App target' unless app
if proj.targets.any? { |t| t.name == NAME }
  puts "#{NAME} is already in the project"
  exit 0
end

ext = proj.new_target(:app_extension, NAME, :ios, '17.0')
group = proj.main_group.new_group(NAME, NAME)
ext.add_file_references([group.new_file('ShareViewController.swift')])
group.new_file('Info.plist')

app_settings = app.build_configurations.first.build_settings
ext.build_configurations.each do |c|
  s = c.build_settings
  s['PRODUCT_NAME'] = '$(TARGET_NAME)'
  s['PRODUCT_BUNDLE_IDENTIFIER'] = BUNDLE_ID
  s['INFOPLIST_FILE'] = "#{NAME}/Info.plist"
  s['GENERATE_INFOPLIST_FILE'] = 'NO'
  s['CODE_SIGN_STYLE'] = 'Automatic'
  s['SWIFT_VERSION'] = '5.0'
  s['IPHONEOS_DEPLOYMENT_TARGET'] = '17.0'
  s['TARGETED_DEVICE_FAMILY'] = '1'
  s['SKIP_INSTALL'] = 'YES'
  s['APPLICATION_EXTENSION_API_ONLY'] = 'YES'
  s['MARKETING_VERSION'] = app_settings['MARKETING_VERSION']
  s['CURRENT_PROJECT_VERSION'] = app_settings['CURRENT_PROJECT_VERSION']
  s['LD_RUNPATH_SEARCH_PATHS'] = ['$(inherited)', '@executable_path/Frameworks', '@executable_path/../../Frameworks']
end

# Built before the app, and copied into App.app/PlugIns beside the widgets.
app.add_dependency(ext)
embed = app.copy_files_build_phases.find { |p| p.symbol_dst_subfolder_spec == :plug_ins } || app.new_copy_files_build_phase('Embed Foundation Extensions')
embed.symbol_dst_subfolder_spec = :plug_ins
file = embed.add_file_reference(ext.product_reference, true)
file.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }

proj.save
puts "added #{NAME} (#{BUNDLE_ID}), embedded in App"
