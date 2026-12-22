# frozen_string_literal: true

require_relative "test_helper"

# Passes every vector in clients/conformance, at the vector's time, as its README says.
class ConformanceTest < Minitest::Test
  DIR = File.expand_path("../../conformance", __dir__)
  KEYS = Authstar::Client::StaticKeys.from_jwks(File.read(File.join(DIR, "jwks.json")))
  VECTORS = JSON.parse(File.read(File.join(DIR, "vectors.json"))).fetch("vectors")

  def test_vectors_were_read
    refute_empty VECTORS
  end

  VECTORS.each do |vector|
    define_method("test_#{vector.fetch("name").tr("-", "_")}") do
      verify = lambda do
        Authstar::Client.verify_internal_jwt(vector.fetch("token"), keys: KEYS,
                                                                    expected_tenant: vector.fetch("tenant"),
                                                                    now: vector.fetch("at"))
      end
      if vector.key?("claims")
        assert_equal vector.fetch("claims"), verify.call.to_contract_h, vector.fetch("description")
      else
        err = assert_raises(Authstar::Client::Error, vector.fetch("description")) { verify.call }
        assert_equal vector.fetch("reason"), err.reason, vector.fetch("description")
      end
    end
  end
end
